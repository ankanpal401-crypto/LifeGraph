import axios from "axios";

// ==========================================
// LIFEGRAPH API CONFIGURATION
// ==========================================

const API = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000",
    headers: {
        "Content-Type": "application/json"
    }
});

// ==========================================
// REQUEST INTERCEPTOR
// ATTACH JWT TOKEN
// ==========================================

API.interceptors.request.use(
    function(config) {
        const token = localStorage.getItem("lifegraph_token");

        if (token) {
            config.headers.Authorization = "Bearer " + token;
        }

        return config;
    },
    function(error) {
        return Promise.reject(error);
    }
);

// ==========================================
// RESPONSE INTERCEPTOR
// HANDLE AUTHENTICATION ERRORS
// ==========================================

API.interceptors.response.use(
    function(response) {
        return response;
    },
    function(error) {
        if (
            error.response &&
            error.response.status === 401
        ) {
            localStorage.removeItem("lifegraph_token");
        }

        return Promise.reject(error);
    }
);

// ==========================================
// HEALTH API
// ==========================================

export const getHealth = async function() {
    const response = await API.get("/api/health");
    return response.data;
};

// ==========================================
// MEMORY APIs
// ==========================================

// GET ALL MEMORIES

export const getMemories = async function() {
    const response = await API.get("/api/memories");
    return response.data;
};

// CREATE MEMORY

export const createMemory = async function(memoryData) {
    const response = await API.post(
        "/api/memories",
        memoryData
    );

    return response.data;
};

// DELETE MEMORY

export const deleteMemory = async function(memoryId) {
    const response = await API.delete(
        "/api/memories/" + memoryId
    );

    return response.data;
};
// ==========================================
// AI SEMANTIC MEMORY SEARCH
// ==========================================

export const searchMemories = async function(query, limit = 10) {
    const response = await API.post(
        "/api/search/memories", {
            query: query,
            limit: limit
        }
    );

    return response.data;
};

// ==========================================
// DOCUMENT APIs
// ==========================================

// GET ALL DOCUMENTS

export const getDocuments = async function() {
    const response = await API.get("/api/documents");
    return response.data;
};

// GET SINGLE DOCUMENT

export const getDocument = async function(documentId) {
    const response = await API.get(
        "/api/documents/" + documentId
    );

    return response.data;
};

// UPLOAD DOCUMENT

export const uploadDocument = async function(file) {
    const formData = new FormData();

    formData.append("file", file);

    const response = await API.post(
        "/api/documents/upload",
        formData, {
            headers: {
                "Content-Type": "multipart/form-data"
            }
        }
    );

    return response.data;
};

// DELETE DOCUMENT

export const deleteDocument = async function(documentId) {
    const response = await API.delete(
        "/api/documents/" + documentId
    );

    return response.data;
};

// ==========================================
// KNOWLEDGE GRAPH API
// ==========================================

export const getGraph = async function() {
    const response = await API.get("/api/graph/");
    return response.data;
};


// ==========================================
// NOTIFICATION APIs
// ==========================================

// GET ALL NOTIFICATIONS

export const getNotifications = async function() {
    const response = await API.get("/api/notifications");
    return response.data;
};

// GET UNREAD NOTIFICATION COUNT

export const getUnreadNotificationCount = async function() {
    const response = await API.get(
        "/api/notifications/unread-count"
    );

    return response.data;
};

// CREATE NOTIFICATION

export const createNotification = async function(notificationData) {
    const response = await API.post(
        "/api/notifications",
        notificationData
    );

    return response.data;
};

// MARK ONE NOTIFICATION AS READ

export const markNotificationRead = async function(notificationId) {
    const response = await API.patch(
        `/api/notifications/${notificationId}/read`
    );

    return response.data;
};

// MARK ALL NOTIFICATIONS AS READ

export const markAllNotificationsRead = async function() {
    const response = await API.patch(
        "/api/notifications/read-all"
    );

    return response.data;
};

// DELETE ONE NOTIFICATION

export const deleteNotification = async function(notificationId) {
    const response = await API.delete(
        `/api/notifications/${notificationId}`
    );

    return response.data;
};

// DELETE ALL NOTIFICATIONS

export const deleteAllNotifications = async function() {
    const response = await API.delete(
        "/api/notifications"
    );

    return response.data;
};


// ==========================================
// DEFAULT API EXPORT
// ==========================================

export default API;
