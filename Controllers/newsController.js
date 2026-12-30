const mongoose = require('mongoose');
const newsModel = require('../Models/news');

const ensureArticleHasSlug = async (doc) => {
  if (!doc || doc.slug) return doc;
  try {
    const slug = await newsModel.generateUniqueSlug(doc.title, doc._id);
    doc.slug = slug;
    await newsModel.updateOne({ _id: doc._id, slug: { $exists: false } }, { $set: { slug } });
  } catch (err) {
    console.error('Failed to backfill slug for article:', doc._id, err.message);
  }
  return doc;
};

const createNews = async (req, res, next) => {
  try {
    if (!req.files || !req.files.mainImage) {
      return res.status(400).json({
        status: 'error',
        message: 'Main image is required',
      });
    }

    const slug = await newsModel.generateUniqueSlug(req.body.title);

    const news = await newsModel.create({
      ...req.body,
      slug,
      mainImage: req.files.mainImage[0].path.replace(/\\/g, '/'),
      image1: req.files.image1?.[0]?.path.replace(/\\/g, '/'),
      image2: req.files.image2?.[0]?.path.replace(/\\/g, '/'),
      image3: req.files.image3?.[0]?.path.replace(/\\/g, '/'),
      createdBy: req.user?.id || null,
    });

    res.status(201).json({
      status: 'success',
      message: 'News created successfully!',
      news,
    });
  } catch (error) {
    console.error(error);
    next(error);
  }
};

const getAllNews = async (req, res, next) => {
  const { category } = req.query;

  try {
    const filter = {};
    if (category) {
      filter.category = category;
    }

    const news = await newsModel.find(filter).sort({ createdAt: -1 });

    if (!news || news.length === 0) {
      return res.status(200).json({
        status: 'success',
        message: 'There is no news in the database',
        news: [],
      });
    }

    // Automatically backfill slugs for any legacy articles without one
    for (const item of news) {
      if (!item.slug) {
        await ensureArticleHasSlug(item);
      }
    }

    res.status(200).json({
      status: 'success',
      message: 'news fetched!',
      news,
    });
  } catch (error) {
    console.error(error);
    next(error);
  }
};

const getNewsById = async (req, res, next) => {
  const { id } = req.params;
  try {
    // Support lookup by SEO slug first, then fallback to MongoDB ObjectId
    let news = await newsModel.findOne({ slug: id });

    if (!news && mongoose.Types.ObjectId.isValid(id)) {
      news = await newsModel.findById(id);
    }

    if (!news) {
      return res.status(404).json({
        status: 'error',
        message: `news with identifier: ${id} not found`,
      });
    }

    if (!news.slug) {
      await ensureArticleHasSlug(news);
    }

    res.status(200).json({
      status: 'success',
      message: 'news fetched!',
      news,
    });
  } catch (error) {
    console.error(error);
    next(error);
  }
};

const deleteNewsById = async (req, res, next) => {
  const { id } = req.params;
  try {
    let news = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      news = await newsModel.findByIdAndDelete(id);
    }
    if (!news) {
      news = await newsModel.findOneAndDelete({ slug: id });
    }

    if (!news) {
      return res.status(404).json({
        status: 'error',
        message: `news with id: ${id} not found`,
      });
    }
    res.status(202).json({
      status: 'success',
      message: 'News deleted successfully',
    });
  } catch (error) {
    console.error(error);
    next(error);
  }
};

const updateNews = async (req, res, next) => {
  const { id } = req.params;
  const { title, date, description } = req.body;
  try {
    if (!req.file || !req.file.path) {
      return res.status(400).json({
        status: 'error',
        message: 'Image upload failed or missing',
      });
    }

    const slug = title ? await newsModel.generateUniqueSlug(title, id) : undefined;
    const updatedData = {
      title,
      ...(slug ? { slug } : {}),
      date,
      description,
      mainImage: req.file.path.replace(/\\/g, '/'),
    };
    const updatedEvent = await newsModel.findByIdAndUpdate(id, updatedData, { new: true });
    if (!updatedEvent) {
      return res.status(404).json({
        status: 'error',
        message: `news with id: ${id} not found`,
      });
    }
    res.status(200).json({
      status: 'success',
      message: 'news update successfully',
      updatedEvent,
    });
  } catch (error) {
    console.error(error);
    next(error);
  }
};

module.exports = {
  createNews,
  getAllNews,
  getNewsById,
  deleteNewsById,
  updateNews,
};
