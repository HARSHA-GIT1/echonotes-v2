/**
 * EchoNotes API client
 * Centralized fetch wrapper for all backend endpoints.
 */

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

/**
 * Upload a meeting audio file with optional title.
 * No client-side timeout — Groq processing can take up to ~4 minutes.
 */
export async function uploadMeeting(file, title = null) {
  const formData = new FormData();
  formData.append('file', file);
  if (title) {
    formData.append('title', title);
  }

  const response = await fetch(`${API_BASE}/api/meetings/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Upload failed (HTTP ${response.status})`);
  }

  return response.json();
}

/**
 * Fetch all meetings, newest first.
 */
export async function getMeetings() {
  const response = await fetch(`${API_BASE}/api/meetings`);

  if (!response.ok) {
    throw new Error(`Failed to load meetings (HTTP ${response.status})`);
  }

  return response.json();
}

/**
 * Fetch a single meeting by ID.
 */
export async function getMeeting(id) {
  const response = await fetch(`${API_BASE}/api/meetings/${id}`);

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Meeting not found.');
    }
    throw new Error(`Failed to load meeting (HTTP ${response.status})`);
  }

  return response.json();
}

/**
 * Delete a single meeting by ID.
 */
export async function deleteMeeting(id) {
  const response = await fetch(`${API_BASE}/api/meetings/${id}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Meeting not found.');
    }
    throw new Error(`Failed to delete meeting (HTTP ${response.status})`);
  }

  return response.json();
}
