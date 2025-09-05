const express = require("express")
const Category = require("../models/Category")
const Post = require("../models/Post")
const auth = require("../middleware/auth")

const router = express.Router()

// Get all categories
router.get("/", async (req, res) => {
  try {
    const categories = await Category.find().populate("author", "name")
    res.json({ categories })
  } catch (error) {
    res.status(500).json({ error: "Server error" })
  }
})

// Create category
router.post("/", auth, async (req, res) => {
  try {
    const { name, description, color } = req.body

    const existingCategory = await Category.findOne({ name })
    if (existingCategory) {
      return res.status(400).json({ error: "Category already exists" })
    }

    const category = new Category({
      name,
      description,
      color,
      author: req.user._id,
    })

    await category.save()

    res.status(201).json({ message: "Category created successfully", category })
  } catch (error) {
    res.status(500).json({ error: "Server error" })
  }
})

// Update category
router.put("/:id", auth, async (req, res) => {
  try {
    const { name, description, color } = req.body
    const categoryId = req.params.id

    // Check if category exists and user owns it
    const category = await Category.findById(categoryId)
    if (!category) {
      return res.status(404).json({ error: "Category not found" })
    }

    if (category.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Not authorized to edit this category" })
    }

    // Check for duplicate name (excluding current category)
    if (name && name !== category.name) {
      const existingCategory = await Category.findOne({
        name,
        _id: { $ne: categoryId },
      })
      if (existingCategory) {
        return res.status(400).json({ error: "Category name already exists" })
      }
    }

    // Update category
    const updatedCategory = await Category.findByIdAndUpdate(
      categoryId,
      { name, description, color },
      { new: true, runValidators: true },
    ).populate("author", "name")

    res.json({ message: "Category updated successfully", category: updatedCategory })
  } catch (error) {
    res.status(500).json({ error: "Server error" })
  }
})

// Delete category with validation
router.delete("/:id", auth, async (req, res) => {
  try {
    const categoryId = req.params.id

    // Check if category exists and user owns it
    const category = await Category.findById(categoryId)
    if (!category) {
      return res.status(404).json({ error: "Category not found" })
    }

    if (category.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Not authorized to delete this category" })
    }

    // Check if category is assigned to any posts
    const postsWithCategory = await Post.countDocuments({ categories: categoryId })
    if (postsWithCategory > 0) {
      return res.status(400).json({
        error: `Cannot delete category. It is assigned to ${postsWithCategory} post(s)`,
      })
    }

    await Category.findByIdAndDelete(categoryId)
    res.json({ message: "Category deleted successfully" })
  } catch (error) {
    res.status(500).json({ error: "Server error" })
  }
})

// Merge categories
router.post("/merge", auth, async (req, res) => {
  try {
    const { sourceId, targetId } = req.body

    if (!sourceId || !targetId) {
      return res.status(400).json({ error: "Source and target category IDs are required" })
    }

    if (sourceId === targetId) {
      return res.status(400).json({ error: "Cannot merge category with itself" })
    }

    // Check if both categories exist and user owns them
    const [sourceCategory, targetCategory] = await Promise.all([
      Category.findById(sourceId),
      Category.findById(targetId),
    ])

    if (!sourceCategory || !targetCategory) {
      return res.status(404).json({ error: "One or both categories not found" })
    }

    if (
      sourceCategory.author.toString() !== req.user._id.toString() ||
      targetCategory.author.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ error: "Not authorized to merge these categories" })
    }

    // Update all posts that have the source category to use target category
    await Post.updateMany(
      { categories: sourceId },
      { $pull: { categories: sourceId }, $addToSet: { categories: targetId } },
    )

    // Delete the source category
    await Category.findByIdAndDelete(sourceId)

    res.json({
      message: `Category "${sourceCategory.name}" merged into "${targetCategory.name}" successfully`,
    })
  } catch (error) {
    res.status(500).json({ error: "Server error" })
  }
})

module.exports = router
