const express = require("express")
const Tag = require("../models/Tag")
const Post = require("../models/Post")
const auth = require("../middleware/auth")

const router = express.Router()

// Get all tags
router.get("/", async (req, res) => {
  try {
    const tags = await Tag.find().populate("author", "name")
    res.json({ tags })
  } catch (error) {
    res.status(500).json({ error: "Server error" })
  }
})

// Create tag
router.post("/", auth, async (req, res) => {
  try {
    const { name } = req.body

    const existingTag = await Tag.findOne({ name })
    if (existingTag) {
      return res.status(400).json({ error: "Tag already exists" })
    }

    const tag = new Tag({
      name,
      author: req.user._id,
    })

    await tag.save()

    res.status(201).json({ message: "Tag created successfully", tag })
  } catch (error) {
    res.status(500).json({ error: "Server error" })
  }
})

// PUT route to edit tags
router.put("/:id", auth, async (req, res) => {
  try {
    const { name } = req.body
    const tagId = req.params.id

    // Check if tag exists and user owns it
    const tag = await Tag.findById(tagId)
    if (!tag) {
      return res.status(404).json({ error: "Tag not found" })
    }

    if (tag.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Not authorized to edit this tag" })
    }

    // Check for duplicate name (excluding current tag)
    if (name && name !== tag.name) {
      const existingTag = await Tag.findOne({
        name,
        _id: { $ne: tagId },
      })
      if (existingTag) {
        return res.status(400).json({ error: "Tag name already exists" })
      }
    }

    // Update tag
    const updatedTag = await Tag.findByIdAndUpdate(tagId, { name }, { new: true, runValidators: true }).populate(
      "author",
      "name",
    )

    res.json({ message: "Tag updated successfully", tag: updatedTag })
  } catch (error) {
    res.status(500).json({ error: "Server error" })
  }
})

// DELETE route to delete tags with validation
router.delete("/:id", auth, async (req, res) => {
  try {
    const tagId = req.params.id

    // Check if tag exists and user owns it
    const tag = await Tag.findById(tagId)
    if (!tag) {
      return res.status(404).json({ error: "Tag not found" })
    }

    if (tag.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Not authorized to delete this tag" })
    }

    // Check if tag is assigned to any posts
    const postsWithTag = await Post.countDocuments({ tags: tagId })
    if (postsWithTag > 0) {
      return res.status(400).json({
        error: `Cannot delete tag. It is assigned to ${postsWithTag} post(s)`,
      })
    }

    await Tag.findByIdAndDelete(tagId)
    res.json({ message: "Tag deleted successfully" })
  } catch (error) {
    res.status(500).json({ error: "Server error" })
  }
})

// POST route to merge tags
router.post("/merge", auth, async (req, res) => {
  try {
    const { sourceId, targetId } = req.body

    if (!sourceId || !targetId) {
      return res.status(400).json({ error: "Source and target tag IDs are required" })
    }

    if (sourceId === targetId) {
      return res.status(400).json({ error: "Cannot merge tag with itself" })
    }

    // Check if both tags exist and user owns them
    const [sourceTag, targetTag] = await Promise.all([Tag.findById(sourceId), Tag.findById(targetId)])

    if (!sourceTag || !targetTag) {
      return res.status(404).json({ error: "One or both tags not found" })
    }

    if (
      sourceTag.author.toString() !== req.user._id.toString() ||
      targetTag.author.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ error: "Not authorized to merge these tags" })
    }

    // Update all posts that have the source tag to use target tag
    await Post.updateMany({ tags: sourceId }, { $pull: { tags: sourceId }, $addToSet: { tags: targetId } })

    // Delete the source tag
    await Tag.findByIdAndDelete(sourceId)

    res.json({
      message: `Tag "${sourceTag.name}" merged into "${targetTag.name}" successfully`,
    })
  } catch (error) {
    res.status(500).json({ error: "Server error" })
  }
})

module.exports = router
