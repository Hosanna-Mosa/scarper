// @desc    Get Welcome Message
// @route   GET /api/test
// @access  Public
const getWelcomeMessage = (req, res) => {
  res.status(200).json({
    status: 'success',
    data: {
      message: 'Welcome to the Backend API! MVC structure is fully operational.',
      serverTime: new Date().toLocaleTimeString()
    }
  });
};

module.exports = {
  getWelcomeMessage,
};
