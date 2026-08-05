const Env = require('../../models/Env');
const { encrypt, decrypt } = require('../../utils/encryption');

// @desc    Get all envs for a project
// @route   GET /api/envs/:projectId
const getProjectEnvs = async (req, res) => {
  try {
    const envs = await Env.find({ projectId: req.params.projectId });
    
    // Decrypt values and mask sensitive credential fields
    const decryptedEnvs = envs.map(env => {
        try {
            const parsedValue = JSON.parse(env.value);
            let val = decrypt(parsedValue);
            const keyUpper = (env.key || '').toUpperCase();
            const isSensitive = ['PASSWORD', 'SECRET', 'KEY', 'PASS', 'TOKEN', 'CREDENTIAL', 'MONGODB', 'JWT', 'SMTP'].some(term => keyUpper.includes(term));
            
            if (isSensitive && req.query.showSecret !== 'true') {
                val = val ? '••••••••••••••••' : '';
            }

            return {
                ...env._doc,
                value: val,
                isMasked: isSensitive && req.query.showSecret !== 'true'
            };
        } catch (e) {
            return env;
        }
    });

    res.status(200).json(decryptedEnvs);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Create/Update an env
// @route   POST /api/envs
const upsertEnv = async (req, res) => {
  const { projectId, key, value, envName = 'default' } = req.body;

  if (!projectId || !key || !value) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    const encryptedData = encrypt(value);
    const encryptedValue = JSON.stringify(encryptedData);

    const env = await Env.findOneAndUpdate(
      { projectId, key, envName },
      { value: encryptedValue },
      { upsert: true, new: true }
    );

    res.status(200).json({
        success: true,
        data: {
            id: env._id,
            key: env.key,
            message: 'Environment variable saved securely'
        }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete an env variable
// @route   DELETE /api/envs/:id
const deleteEnv = async (req, res) => {
  try {
    const env = await Env.findById(req.params.id);
    if (!env) {
      return res.status(404).json({ message: 'Env variable not found' });
    }
    await env.deleteOne();
    res.status(200).json({ success: true, message: 'Env variable removed' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Bulk Create/Update envs
// @route   POST /api/envs/bulk
const bulkUpsertEnvs = async (req, res) => {
  const { projectId, envs, envName = 'default' } = req.body; // envs is an array of {key, value}

  if (!projectId || !Array.isArray(envs)) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    const results = await Promise.all(
      envs.map(async (item) => {
        const encryptedData = encrypt(item.value);
        const encryptedValue = JSON.stringify(encryptedData);
        return await Env.findOneAndUpdate(
          { projectId, key: item.key, envName },
          { value: encryptedValue },
          { upsert: true, new: true }
        );
      })
    );

    res.status(200).json({
      success: true,
      count: results.length,
      message: 'Environment variables updated successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error during bulk update' });
  }
};

// @desc    Bulk replace envs (Delete existing for this envName and insert new ones)
// @route   PUT /api/envs/bulk-replace
const bulkReplaceEnvs = async (req, res) => {
  const { projectId, envs, envName = 'default' } = req.body;

  if (!projectId || !Array.isArray(envs)) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    // Delete existing variables for this project and envName
    await Env.deleteMany({ projectId, envName });

    // Insert new ones
    const results = await Promise.all(
      envs.map(async (item) => {
        const encryptedData = encrypt(item.value);
        const encryptedValue = JSON.stringify(encryptedData);
        return await Env.create({
          projectId,
          key: item.key,
          value: encryptedValue,
          envName
        });
      })
    );

    res.status(200).json({
      success: true,
      count: results.length,
      message: 'Environment variables replaced successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error during bulk replacement' });
  }
};

module.exports = {
  getProjectEnvs,
  upsertEnv,
  deleteEnv,
  bulkUpsertEnvs,
  bulkReplaceEnvs
};
