"use client"

import { useState, useEffect } from "react"
import api from "../utils/api"

const Tags = () => {
  const [tags, setTags] = useState([])
  const [newTagName, setNewTagName] = useState("")
  const [editingTag, setEditingTag] = useState(null)
  const [editTagName, setEditTagName] = useState("")
  const [showMergeModal, setShowMergeModal] = useState(false)
  const [mergeForm, setMergeForm] = useState({
    sourceId: "",
    targetId: "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  useEffect(() => {
    fetchTags()
  }, [])

  const fetchTags = async () => {
    try {
      const response = await api.get("api/v1/tags")
      setTags(response.data.tags)
    } catch (error) {
      console.error("Error fetching tags:", error)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!newTagName.trim()) {
      setError("Tag name is required")
      return
    }

    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const response = await api.post("api/v1/tags", {
        name: newTagName.trim(),
      })
      setTags([...tags, response.data.tag])
      setNewTagName("")
      setSuccess("Tag created successfully!")
    } catch (error) {
      setError(error.response?.data?.error || "Error creating tag")
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (tag) => {
    setEditingTag(tag._id)
    setEditTagName(tag.name)
    setError("")
    setSuccess("")
  }

  const handleEditSubmit = async (e) => {
    e.preventDefault()

    if (!editTagName.trim()) {
      setError("Tag name is required")
      return
    }

    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const response = await api.put(`api/v1/tags/${editingTag}`, {
        name: editTagName.trim(),
      })
      setTags(tags.map((tag) => (tag._id === editingTag ? response.data.tag : tag)))
      setEditingTag(null)
      setEditTagName("")
      setSuccess("Tag updated successfully!")
    } catch (error) {
      setError(error.response?.data?.error || "Error updating tag")
    } finally {
      setLoading(false)
    }
  }

  const cancelEdit = () => {
    setEditingTag(null)
    setEditTagName("")
    setError("")
  }

  const handleDelete = async (tagId, tagName) => {
    if (!window.confirm(`Are you sure you want to delete "${tagName}"?`)) {
      return
    }

    setLoading(true)
    setError("")
    setSuccess("")

    try {
      await api.delete(`api/v1/tags/${tagId}`)
      setTags(tags.filter((tag) => tag._id !== tagId))
      setSuccess("Tag deleted successfully!")
    } catch (error) {
      setError(error.response?.data?.error || "Error deleting tag")
    } finally {
      setLoading(false)
    }
  }

  const handleMerge = async (e) => {
    e.preventDefault()

    if (!mergeForm.sourceId || !mergeForm.targetId) {
      setError("Please select both source and target tags")
      return
    }

    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const response = await api.post("api/v1/tags/merge", mergeForm)
      await fetchTags() // Refresh the list
      setShowMergeModal(false)
      setMergeForm({ sourceId: "", targetId: "" })
      setSuccess(response.data.message)
    } catch (error) {
      setError(error.response?.data?.error || "Error merging tags")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mt-4">
      <div className="row">
        <div className="col-12">
          <h1>Manage Tags</h1>
          <p className="lead">Create tags to help categorize your blog posts.</p>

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
              <h5 className="mb-0">Create New Tag</h5>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="tagName" className="form-label">
                    Tag Name *
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="tagName"
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    placeholder="Enter tag name..."
                    required
                  />
                </div>

                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? "Creating..." : "Create Tag"}
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Existing Tags</h5>
              {tags.length > 1 && (
                <button className="btn btn-sm btn-outline-secondary" onClick={() => setShowMergeModal(true)}>
                  Merge Tags
                </button>
              )}
            </div>
            <div className="card-body">
              {tags.length > 0 ? (
                <div className="list-group">
                  {tags.map((tag) => (
                    <div key={tag._id} className="list-group-item">
                      {editingTag === tag._id ? (
                        <form onSubmit={handleEditSubmit} className="d-flex align-items-center gap-2">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            value={editTagName}
                            onChange={(e) => setEditTagName(e.target.value)}
                            placeholder="Tag name"
                            required
                          />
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
                            <span className="badge bg-secondary me-2">#{tag.name}</span>
                            <small className="text-muted">By {tag.author?.name || "Unknown"}</small>
                          </div>
                          <div className="btn-group btn-group-sm">
                            <button
                              className="btn btn-outline-primary btn-sm"
                              onClick={() => handleEdit(tag)}
                              disabled={loading}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleDelete(tag._id, tag.name)}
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
                <p className="text-muted">No tags created yet.</p>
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
                <h5 className="modal-title">Merge Tags</h5>
                <button type="button" className="btn-close" onClick={() => setShowMergeModal(false)}></button>
              </div>
              <form onSubmit={handleMerge}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Source Tag (will be deleted)</label>
                    <select
                      className="form-select"
                      value={mergeForm.sourceId}
                      onChange={(e) => setMergeForm({ ...mergeForm, sourceId: e.target.value })}
                      required
                    >
                      <option value="">Select source tag...</option>
                      {tags.map((tag) => (
                        <option key={tag._id} value={tag._id} disabled={tag._id === mergeForm.targetId}>
                          {tag.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Target Tag (will keep)</label>
                    <select
                      className="form-select"
                      value={mergeForm.targetId}
                      onChange={(e) => setMergeForm({ ...mergeForm, targetId: e.target.value })}
                      required
                    >
                      <option value="">Select target tag...</option>
                      {tags.map((tag) => (
                        <option key={tag._id} value={tag._id} disabled={tag._id === mergeForm.sourceId}>
                          {tag.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="alert alert-warning">
                    <strong>Warning:</strong> This action cannot be undone. All posts assigned to the source tag will be
                    moved to the target tag, and the source tag will be deleted.
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowMergeModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-warning" disabled={loading}>
                    {loading ? "Merging..." : "Merge Tags"}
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

export default Tags
