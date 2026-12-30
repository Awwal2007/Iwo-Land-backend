const facebookModel = require('../Models/facebook');

const DEFAULT_FACEBOOK_PAGE_URL =
  process.env.FACEBOOK_PAGE_URL || 'https://www.facebook.com/iwoland';

const isValidFacebookUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      /(^|\.)(facebook\.com|fb\.com|fb\.watch)$/i.test(parsed.hostname)
    );
  } catch {
    return false;
  }
};

// Get the configured Facebook Page URL (for automatic timeline feed)
const getFacebookPage = async (req, res, next) => {
  try {
    const pageDoc = await facebookModel.findOne({ type: 'page' }).sort({ updatedAt: -1 });
    res.status(200).json({
      status: 'success',
      facebookPageUrl: pageDoc?.facebookLink || DEFAULT_FACEBOOK_PAGE_URL,
      isCustom: Boolean(pageDoc?.facebookLink),
    });
  } catch (error) {
    console.error(error);
    next(error);
  }
};

// Set or update the Facebook Page URL (Admin only)
const setFacebookPage = async (req, res, next) => {
  const { facebookPageUrl } = req.body;
  try {
    if (!isValidFacebookUrl(facebookPageUrl)) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide a valid Facebook Page URL (e.g. https://www.facebook.com/YourPageName).',
      });
    }

    const cleanUrl = facebookPageUrl.trim();
    const pageDoc = await facebookModel.findOneAndUpdate(
      { type: 'page' },
      { facebookLink: cleanUrl, type: 'page' },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.status(200).json({
      status: 'success',
      message: 'Facebook Page URL updated successfully! Posts from this page will now appear automatically.',
      facebookPageUrl: pageDoc.facebookLink,
    });
  } catch (error) {
    console.error(error);
    next(error);
  }
};

// Create a new pinned/featured Facebook post link
const createFacebookUrl = async (req, res, next) => {
  const { facebookLink } = req.body;
  try {
    if (!isValidFacebookUrl(facebookLink)) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide a valid Facebook post URL.',
      });
    }

    const facebook = await facebookModel.create({
      facebookLink: facebookLink.trim(),
      type: 'post',
    });

    res.status(201).json({
      status: 'success',
      message: 'Facebook post link added successfully!',
      facebook,
    });
  } catch (error) {
    console.error(error);
    next(error);
  }
};

// Get all pinned/featured Facebook post links
const getAllFacebookUrl = async (req, res, next) => {
  const { category } = req.query;

  try {
    const filter = { type: { $ne: 'page' } };
    if (category) {
      filter.category = category;
    }

    const facebook = await facebookModel.find(filter).sort({ createdAt: -1 });

    res.status(200).json({
      status: 'success',
      message:
        facebook.length === 0
          ? 'There are no pinned post links in the database'
          : 'Facebook URLs fetched successfully',
      facebook,
    });
  } catch (error) {
    console.error(error);
    next(error);
  }
};

// Delete a Facebook post link by ID
const deleteFacebookUrlById = async (req, res, next) => {
  const { id } = req.params;

  try {
    const facebookLink = await facebookModel.findByIdAndDelete(id);

    if (!facebookLink) {
      return res.status(404).json({
        status: 'error',
        message: `URL link with id: ${id} not found`,
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Facebook post link deleted successfully',
    });
  } catch (error) {
    console.error(error);
    next(error);
  }
};

module.exports = {
  getFacebookPage,
  setFacebookPage,
  createFacebookUrl,
  getAllFacebookUrl,
  deleteFacebookUrlById,
};
