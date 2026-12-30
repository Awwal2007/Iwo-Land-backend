const express = require('express');
const facebookRouter = express.Router();

const {
  getFacebookPage,
  setFacebookPage,
  createFacebookUrl,
  deleteFacebookUrlById,
  getAllFacebookUrl,
} = require('../Controllers/facebookController');
const isLoggedIn = require('../Middlewares/isLoggedIn');

facebookRouter.get('/page', getFacebookPage);
facebookRouter.put('/page', isLoggedIn, setFacebookPage);

facebookRouter.post('/', isLoggedIn, createFacebookUrl);
facebookRouter.delete('/:id', isLoggedIn, deleteFacebookUrlById);
facebookRouter.get('/', getAllFacebookUrl);

module.exports = facebookRouter;
