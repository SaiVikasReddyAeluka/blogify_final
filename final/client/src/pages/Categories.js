"use client"

import { useState, useEffect } from "react"
import api from "../utils/api"

const Categories = () => {
  const [categories, setCategories] = useState([])
  const [newCategory, setNewCategory] = useState({
    name: "",
    description: "",
    color: "#007bff",
  })
  const [editingCategory, setEditingCategory] = useState(null)
  const [editForm, setEditForm] = useState({
    name: "",
    description: "",
    color: "#007bff",
  })
  const [showMergeModal, setShowMergeModal] = useState(false)
  const [mergeForm, setMergeForm] = useState({
    sourceId: "",
    targetId: "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      const response = await api.get("api/v1/categories")
      setCategories(response.data.categories)
    } catch (error) {
      console.error("Error fetching categories:", error)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!newCategory.name.trim()) {
      setError("Category name is required")
      return
    }

    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const response = await api.post("api/v1/categories", newCategory)
      setCategories([...categories, response.data.category])
      setNewCategory({ name: "", description: "", color: "#007bff" })
      setSuccess("Category created successfully!")
    } catch (error) {
      setError(error.response?.data?.error || "Error creating category")
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (category) => {
    setEditingCategory(category._id)
    setEditForm({
      name: category.name,
      description: category.description || "",
      color: category.color,
    })
    setError("")
    setSuccess("")
  }

  const handleEditSubmit = async (e) => {
    e.preventDefault()

    if (!editForm.name.trim()) {
      setError("Category name is required")
      return
    }

    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const response = await api.put(`api/v1/categories/${editingCategory}`, editForm)
      setCategories(categories.map((cat) => (cat._id === editingCategory ? response.data.category : cat)))
      setEditingCategory(null)
      setSuccess("Category updated successfully!")
    } catch (error) {
      setError(error.response?.data?.error || "Error updating category")
    } finally {
      setLoading(false)
    }
  }

  const cancelEdit = () => {
    setEditingCategory(null)
    setEditForm({ name: "", description: "", color: "#007bff" })
    setError("")
  }

  const handleDelete = async (categoryId, categoryName) => {
    if (!window.confirm(`Are you sure you want to delete "${categoryName}"?`)) {
      return
    }

    setLoading(true)
    setError("")
    setSuccess("")

    try {
      await api.delete(`api/v1/categories/${categoryId}`)
      setCategories(categories.filter((cat) => cat._id !== categoryId))
      setSuccess("Category deleted successfully!")
    } catch (error) {
      setError(error.response?.data?.error || "Error deleting category")
    } finally {
      setLoading(false)
    }
  }

  const handleMerge = async (e) => {
    e.preventDefault()

    if (!mergeForm.sourceId || !mergeForm.targetId) {
      setError("Please select both source and target categories")
      return
    }

    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const response = await api.post("api/v1/categories/merge", mergeForm)
      await fetchCategories() // Refresh the list
      setShowMergeModal(false)
      setMergeForm({ sourceId: "", targetId: "" })
      setSuccess(response.data.message)
    } catch (error) {
      setError(error.response?.data?.error || "Error merging categories")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mt-4">
      <div className="row">
        <div className="col-12">
          <h1>Manage Categories</h1>
          <p className="lead">Organize your blog posts with categories.</p>

          {error && (
            <div className="alert alert-danger alert-dismissible fade show" role="alert">
              {error}
              <button type="button" className="btn-close" onClick={() => setError("")}></button>
            </div>
          )}

          {success && (
            <div className="alert alert-success alert-dismissible fade show" role="alert">
              {success}
              <button type="button" className="btn-close" onClick={() => setSuccess("")}></button>
            </div>
          )}
        </div>
      </div>

      <div className="row">
        <div className="col-md-6">
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0">Create New Category</h5>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="name" className="form-label">
                    Name *
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="name"
                    value={newCategory.name}
                    onChange={(e) =>
                      setNewCategory({
                        ...newCategory,
                        name: e.target.value,
                      })
                    }
                    placeholder="Enter category name..."
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="description" className="form-label">
                    Description
                  </label>
                  <textarea
                    className="form-control"
                    id="description"
                    rows="3"
                    value={newCategory.description}
                    onChange={(e) =>
                      setNewCategory({
                        ...newCategory,
                        description: e.target.value,
                      })
                    }
                    placeholder="Enter category description..."
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="color" className="form-label">
                    Color
                  </label>
                  <input
                    type="color"
                    className="form-control form-control-color"
                    id="color"
                    value={newCategory.color}
                    onChange={(e) =>
                      setNewCategory({
                        ...newCategory,
                        color: e.target.value,
                      })
                    }
                  />
                </div>

                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? "Creating..." : "Create Category"}
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Existing Categories</h5>
              {categories.length > 1 && (
                <button className="btn btn-sm btn-outline-secondary" onClick={() => setShowMergeModal(true)}>
                  Merge Categories
                </button>
              )}
            </div>
            <div className="card-body">
              {categories.length > 0 ? (
                <div className="list-group">
                  {categories.map((category) => (
                    <div key={category._id} className="list-group-item">
                      {editingCategory === category._id ? (
                        <form onSubmit={handleEditSubmit}>
                          <div className="mb-2">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={editForm.name}
                              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                              placeholder="Category name"
                              required
                            />
                          </div>
                          <div className="mb-2">
                            <textarea
                              className="form-control form-control-sm"
                              rows="2"
                              value={editForm.description}
                              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                              placeholder="Description"
                            />
                          </div>
                          <div className="mb-2">
                            <input
                              type="color"
                              className="form-control form-control-color form-control-sm"
                              value={editForm.color}
                              onChange={(e) => setEditForm({ ...editForm, color: e.target.value })}
                            />
                          </div>
                          <div className="btn-group btn-group-sm">
                            <button type="submit" className="btn btn-success" disabled={loading}>
                              Save
                            </button>
                            <button type="button" className="btn btn-secondary" onClick={cancelEdit}>
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <span className="badge me-2" style={{ backgroundColor: category.color }}>
                              {category.name}
                            </span>
                            {category.description && (
                              <small className="text-muted d-block">{category.description}</small>
                            )}
                            <small className="text-muted">By {category.author?.name || "Unknown"}</small>
                          </div>
                          <div className="btn-group btn-group-sm">
                            <button
                              className="btn btn-outline-primary btn-sm"
                              onClick={() => handleEdit(category)}
                              disabled={loading}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleDelete(category._id, category.name)}
                              disabled={loading}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted">No categories created yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {showMergeModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Merge Categories</h5>
                <button type="button" className="btn-close" onClick={() => setShowMergeModal(false)}></button>
              </div>
              <form onSubmit={handleMerge}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Source Category (will be deleted)</label>
                    <select
                      className="form-select"
                      value={mergeForm.sourceId}
                      onChange={(e) => setMergeForm({ ...mergeForm, sourceId: e.target.value })}
                      required
                    >
                      <option value="">Select source category...</option>
                      {categories.map((cat) => (
                        <option key={cat._id} value={cat._id} disabled={cat._id === mergeForm.targetId}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Target Category (will keep)</label>
                    <select
                      className="form-select"
                      value={mergeForm.targetId}
                      onChange={(e) => setMergeForm({ ...mergeForm, targetId: e.target.value })}
                      required
                    >
                      <option value="">Select target category...</option>
                      {categories.map((cat) => (
                        <option key={cat._id} value={cat._id} disabled={cat._id === mergeForm.sourceId}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="alert alert-warning">
                    <strong>Warning:</strong> This action cannot be undone. All posts assigned to the source category
                    will be moved to the target category, and the source category will be deleted.
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowMergeModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-warning" disabled={loading}>
                    {loading ? "Merging..." : "Merge Categories"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Categories
