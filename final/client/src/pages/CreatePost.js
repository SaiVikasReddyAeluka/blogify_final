"use client"

import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import api from "../utils/api"
import RichTextEditor from "../components/RichTextEditor"

const CreatePost = () => {
  const [title, setTitle] = useState("")
  const [content, setContent] = useState("")
  const [excerpt, setExcerpt] = useState("")
  const [categories, setCategories] = useState([])
  const [tags, setTags] = useState([])
  const [selectedCategories, setSelectedCategories] = useState([])
  const [selectedTags, setSelectedTags] = useState([])
  const [status, setStatus] = useState("draft")
  const [scheduledDate, setScheduledDate] = useState("")
  const [isPreviewMode, setIsPreviewMode] = useState(false)
  const [mediaFiles, setMediaFiles] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const navigate = useNavigate()

  useEffect(() => {
    fetchCategories()
    fetchTags()
  }, [])

  const fetchCategories = async () => {
    try {
      const response = await api.get("api/v1/categories")
      setCategories(response.data.categories || [])
    } catch (error) {
      console.error("Error fetching categories:", error)
      setCategories([])
    }
  }

  const fetchTags = async () => {
    try {
      const response = await api.get("api/v1/tags")
      setTags(response.data.tags || [])
    } catch (error) {
      console.error("Error fetching tags:", error)
      setTags([])
    }
  }

  const validateMultimedia = (files) => {
    const supportedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp", "video/mp4", "video/webm"]
    const maxFileSize = 10 * 1024 * 1024 // 10MB

    for (const file of files) {
      if (!supportedTypes.includes(file.type)) {
        throw new Error(`Unsupported file type: ${file.type}. Supported types: JPEG, PNG, GIF, WebP, MP4, WebM`)
      }
      if (file.size > maxFileSize) {
        throw new Error(`File size too large: ${file.name}. Maximum size is 10MB`)
      }
    }
    return true
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!title.trim() || !content.trim()) {
      setError("Title and content are required")
      return
    }

    if (status === "scheduled" && !scheduledDate) {
      setError("Scheduled date and time are required when status is scheduled")
      return
    }

    try {
      if (mediaFiles.length > 0) {
        validateMultimedia(mediaFiles)
      }
    } catch (validationError) {
      setError(validationError.message)
      return
    }

    if (status === "scheduled" && scheduledDate) {
      const scheduleTime = new Date(scheduledDate)
      const now = new Date()
      if (scheduleTime <= now) {
        setError("Scheduled date must be in the future")
        return
      }
    }

    setLoading(true)
    setError("")

    try {
      let uploadedMedia = []
      
      // Upload media files if any
      if (mediaFiles.length > 0) {
        const formData = new FormData()
        mediaFiles.forEach((file) => {
          formData.append("media", file)
        })

        try {
          const uploadResponse = await api.post("api/v1/posts/upload", formData, {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          })
          uploadedMedia = uploadResponse.data.files || []
        } catch (uploadError) {
          console.error("Media upload error:", uploadError)
          setError("Failed to upload media files. Please try again.")
          setLoading(false)
          return
        }
      }

      // Prepare post data with proper field names matching backend expectations
      const postData = {
        title: title.trim(),
        content: content,
        excerpt: excerpt.trim() || undefined, // Don't send empty strings
        categories: selectedCategories.length > 0 ? selectedCategories : undefined,
        tags: selectedTags.length > 0 ? selectedTags : undefined,
        status: status,
        media: uploadedMedia.length > 0 ? uploadedMedia : undefined,
      }

      // Add scheduling data if needed
      if (status === "scheduled" && scheduledDate) {
        postData.scheduledPublishDate = scheduledDate
      }

      // Remove undefined values to avoid sending them
      Object.keys(postData).forEach(key => {
        if (postData[key] === undefined) {
          delete postData[key]
        }
      })

      console.log("Sending post data:", postData) // Debug log

      const response = await api.post("api/v1/posts", postData)
      console.log("Post created successfully:", response.data)
      navigate("/dashboard")
    } catch (error) {
      console.error("Error creating post:", error)
      
      // Better error handling
      let errorMessage = "Error creating post"
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error
      } else if (error.response?.data?.details) {
        // Handle validation errors
        const details = error.response.data.details
        errorMessage = details.map(detail => detail.msg).join(", ")
      } else if (error.message) {
        errorMessage = error.message
      }
      
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleCategoryChange = (categoryId) => {
    setSelectedCategories((prev) =>
      prev.includes(categoryId) ? prev.filter((id) => id !== categoryId) : [...prev, categoryId],
    )
  }

  const handleTagChange = (tagId) => {
    setSelectedTags((prev) => (prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]))
  }

  const handleMediaUpload = async (files) => {
    try {
      validateMultimedia(files)
      const newFiles = Array.from(files)
      setMediaFiles([...mediaFiles, ...newFiles])
      setError("")
    } catch (validationError) {
      setError(validationError.message)
    }
  }

  const removeMediaFile = (index) => {
    setMediaFiles(mediaFiles.filter((_, i) => i !== index))
  }

  // Clean up object URLs to prevent memory leaks
  const createPreviewURL = (file) => {
    if (file.url) return file.url
    if (file instanceof File) return URL.createObjectURL(file)
    return "/placeholder.svg"
  }

  const PreviewPost = () => (
    <div className="card">
      <div className="card-body">
        <h1 className="card-title">{title || "Untitled Post"}</h1>
        {excerpt && <p className="lead text-muted">{excerpt}</p>}
        <hr />
        <div className="post-content" dangerouslySetInnerHTML={{ __html: content || "<p>No content yet...</p>" }} />
        {mediaFiles.length > 0 && (
          <div className="mt-3">
            <h6>Media Files:</h6>
            <div className="row">
              {mediaFiles.map((file, index) => {
                const previewURL = createPreviewURL(file)
                const isImage = (file.type || file.mimeType || '').startsWith("image/")
                
                return (
                  <div key={index} className="col-md-4 mb-2">
                    {isImage ? (
                      <img
                        src={previewURL}
                        alt={file.originalName || file.name}
                        className="img-fluid rounded"
                        style={{ maxHeight: "200px", objectFit: "cover" }}
                        onLoad={() => {
                          // Clean up object URL after image loads
                          if (file instanceof File) {
                            setTimeout(() => URL.revokeObjectURL(previewURL), 1000)
                          }
                        }}
                      />
                    ) : (
                      <video
                        src={previewURL}
                        controls
                        className="img-fluid rounded"
                        style={{ maxHeight: "200px" }}
                        onLoadedData={() => {
                          // Clean up object URL after video loads
                          if (file instanceof File) {
                            setTimeout(() => URL.revokeObjectURL(previewURL), 1000)
                          }
                        }}
                      />
                    )}
                    <p className="small text-muted mt-1">{file.originalName || file.name}</p>
                  </div>
                )
              })}
            </div>
          </div>
        )}
        <div className="mt-3">
          <small className="text-muted">
            Categories:{" "}
            {selectedCategories.length > 0
              ? categories
                  .filter((c) => selectedCategories.includes(c._id))
                  .map((c) => c.name)
                  .join(", ")
              : "None"}
          </small>
        </div>
        <div className="mt-1">
          <small className="text-muted">
            Tags:{" "}
            {selectedTags.length > 0
              ? tags
                  .filter((t) => selectedTags.includes(t._id))
                  .map((t) => t.name)
                  .join(", ")
              : "None"}
          </small>
        </div>
      </div>
    </div>
  )

  if (isPreviewMode) {
    return (
      <div className="container mt-4">
        <div className="row">
          <div className="col-12">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h1>Preview Post</h1>
              <button className="btn btn-secondary" onClick={() => setIsPreviewMode(false)}>
                Back to Editor
              </button>
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-12">
            <PreviewPost />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mt-4">
      <div className="row">
        <div className="col-12">
          <h1>Create New Post</h1>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="row">
          <div className="col-lg-8">
            <div className="card">
              <div className="card-body">
                <div className="mb-3">
                  <label htmlFor="title" className="form-label">
                    Title *
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter post title..."
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="excerpt" className="form-label">
                    Excerpt
                  </label>
                  <textarea
                    className="form-control"
                    id="excerpt"
                    rows="3"
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    placeholder="Brief description of your post..."
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Content *</label>
                  <RichTextEditor
                    value={content}
                    onChange={setContent}
                    placeholder="Write your post content here..."
                    onMediaUpload={handleMediaUpload}
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Media Files</label>
                  <input
                    type="file"
                    className="form-control"
                    multiple
                    accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm"
                    onChange={(e) => handleMediaUpload(e.target.files)}
                  />
                  <div className="form-text">Supported formats: JPEG, PNG, GIF, WebP, MP4, WebM (Max 10MB each)</div>

                  {mediaFiles.length > 0 && (
                    <div className="mt-2">
                      <h6>Uploaded Files:</h6>
                      {mediaFiles.map((file, index) => (
                        <div
                          key={index}
                          className="d-flex justify-content-between align-items-center border rounded p-2 mb-1"
                        >
                          <span className="small">
                            {file.name || file.originalName} ({((file.size || 0) / 1024 / 1024).toFixed(2)} MB)
                          </span>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => removeMediaFile(index)}
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="card mb-3">
              <div className="card-header">
                <h6 className="mb-0">Publish Settings</h6>
              </div>
              <div className="card-body">
                <div className="mb-3">
                  <label htmlFor="status" className="form-label">
                    Status
                  </label>
                  <select
                    className="form-select"
                    id="status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="scheduled">Scheduled</option>
                  </select>
                </div>

                {status === "scheduled" && (
                  <div className="mb-3">
                    <label htmlFor="scheduledDate" className="form-label">
                      Publish Date & Time *
                    </label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      id="scheduledDate"
                      value={scheduledDate}
                      onChange={(e) => setScheduledDate(e.target.value)}
                      min={new Date().toISOString().slice(0, 16)}
                      required={status === "scheduled"}
                    />
                  </div>
                )}

                <div className="d-grid gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-info"
                    onClick={() => setIsPreviewMode(true)}
                    disabled={!title.trim() || !content.trim()}
                  >
                    Preview Post
                  </button>

                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading
                      ? "Creating..."
                      : status === "published"
                        ? "Publish"
                        : status === "scheduled"
                          ? "Schedule"
                          : "Save Draft"}
                  </button>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => navigate("/dashboard")}>
                    Cancel
                  </button>
                </div>
              </div>
            </div>

            <div className="card mb-3">
              <div className="card-header">
                <h6 className="mb-0">Categories</h6>
              </div>
              <div className="card-body">
                {categories.length > 0 ? (
                  categories.map((category) => (
                    <div key={category._id} className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id={`category-${category._id}`}
                        checked={selectedCategories.includes(category._id)}
                        onChange={() => handleCategoryChange(category._id)}
                      />
                      <label className="form-check-label" htmlFor={`category-${category._id}`}>
                        {category.name}
                      </label>
                    </div>
                  ))
                ) : (
                  <p className="text-muted">No categories available</p>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h6 className="mb-0">Tags</h6>
              </div>
              <div className="card-body">
                {tags.length > 0 ? (
                  tags.map((tag) => (
                    <div key={tag._id} className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id={`tag-${tag._id}`}
                        checked={selectedTags.includes(tag._id)}
                        onChange={() => handleTagChange(tag._id)}
                      />
                      <label className="form-check-label" htmlFor={`tag-${tag._id}`}>
                        {tag.name}
                      </label>
                    </div>
                  ))
                ) : (
                  <p className="text-muted">No tags available</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}

export default CreatePost