const Project = require('../../models/Project');
const Env = require('../../models/Env');

// @desc    Get all user projects
// @route   GET /api/projects
const getProjects = async (req, res) => {
  try {
    const projects = await Project.find({});
    res.status(200).json(projects);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Create a project
// @route   POST /api/projects
const createProject = async (req, res) => {
  const { name, repoLinks, tags } = req.body;

  if (!name) {
    return res.status(400).json({ message: 'Project name is required' });
  }

  try {
    const project = await Project.create({
      name,
      repoLinks: Array.isArray(repoLinks) ? repoLinks : (repoLinks ? [repoLinks] : []),
      tags,
      userId: req.user.id,
    });
    res.status(201).json(project);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update a project
// @route   PUT /api/projects/:id
const updateProject = async (req, res) => {
  const { name, repoLinks, tags } = req.body;

  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (name) project.name = name;
    if (repoLinks) project.repoLinks = repoLinks;
    if (tags) project.tags = tags;

    const updatedProject = await project.save();
    res.status(200).json(updatedProject);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete a project
// @route   DELETE /api/projects/:id
const deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Delete all environment variables associated with this project
    await Env.deleteMany({ projectId: req.params.id });

    // Delete the project itself
    await project.deleteOne();

    res.status(200).json({ success: true, message: 'Project and associated variables removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
};
