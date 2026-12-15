
import { useEffect, useRef, useState } from "react";

import {
    FileText,
    FileUp,
    File,
    Search,
    Trash2,
    Eye,
    X,
    RefreshCw,
    Upload,
    FileCheck,
} from "lucide-react";

import {
    getDocuments,
    uploadDocument,
    deleteDocument,
    getDocument,
} from "../services/api";

import "./Documents.css";

function Documents() {
    const fileInputRef = useRef(null);

    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [search, setSearch] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [selectedDocument, setSelectedDocument] = useState(null);
    const [previewLoading, setPreviewLoading] = useState(false);

    const loadDocuments = async () => {
        try {
            setError("");

            const data = await getDocuments();

            setDocuments(data.documents || []);
        } catch (err) {
            console.error("Documents loading error:", err);

            setError(
                err.response?.data?.detail ||
                "Unable to load documents. Check your backend."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDocuments();
    }, []);

    const handleFileSelection = async (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        const extension = file.name.split(".").pop().toLowerCase();

        if (!["pdf", "docx"].includes(extension)) {
            setError("Only PDF and DOCX files are supported.");
            event.target.value = "";
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            setError("Maximum file size is 10 MB.");
            event.target.value = "";
            return;
        }

        try {
            setUploading(true);
            setError("");
            setSuccess("");

            const result = await uploadDocument(file);

            setSuccess(
                result.message || "Document uploaded successfully."
            );

            await loadDocuments();
        } catch (err) {
            console.error("Document upload error:", err);

            setError(
                err.response?.data?.detail ||
                "Document upload failed."
            );
        } finally {
            setUploading(false);
            event.target.value = "";
        }
    };

    const handleDelete = async (documentId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this document?"
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await deleteDocument(documentId);

            setDocuments((previous) =>
                previous.filter((doc) => doc.id !== documentId)
            );

            if (
                selectedDocument &&
                selectedDocument.id === documentId
            ) {
                setSelectedDocument(null);
            }

            setSuccess("Document deleted successfully.");
        } catch (err) {
            console.error("Document deletion error:", err);

            setError(
                err.response?.data?.detail ||
                "Could not delete document."
            );
        }
    };

    const handlePreview = async (documentId) => {
        try {
            setPreviewLoading(true);
            setError("");

            const result = await getDocument(documentId);

            setSelectedDocument(result.document);
        } catch (err) {
            console.error("Document preview error:", err);

            setError(
                err.response?.data?.detail ||
                "Unable to open this document."
            );
        } finally {
            setPreviewLoading(false);
        }
    };

    const filteredDocuments = documents.filter((doc) =>
        doc.title.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <main className="documents-page">

            {/* HEADER */}

            <header className="documents-header">
                <div>
                    <div className="documents-eyebrow">
                        <FileText size={14} />
                        PERSONAL KNOWLEDGE LIBRARY
                    </div>

                    <h1>My Documents</h1>

                    <p>
                        Store, organize and revisit your important documents
                        in one private workspace.
                    </p>
                </div>

                <button
                    className="document-upload-button"
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                >
                    {uploading ? (
                        <RefreshCw size={17} className="document-spin" />
                    ) : (
                        <Upload size={17} />
                    )}

                    {uploading ? "Uploading..." : "Upload Document"}
                </button>

                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx"
                    hidden
                    onChange={handleFileSelection}
                />
            </header>

            {/* NOTIFICATIONS */}

            {error && (
                <div className="documents-error">
                    {error}
                </div>
            )}

            {success && (
                <div className="documents-success">
                    {success}
                </div>
            )}

            {/* STATISTICS */}

            <section className="documents-stats">
                <div className="documents-stat-card">
                    <div className="documents-stat-icon">
                        <FileText size={21} />
                    </div>

                    <div>
                        <span>Total Documents</span>
                        <strong>{documents.length}</strong>
                    </div>
                </div>

                <div className="documents-stat-card">
                    <div className="documents-stat-icon">
                        <FileCheck size={21} />
                    </div>

                    <div>
                        <span>Processed Documents</span>
                        <strong>{documents.length}</strong>
                    </div>
                </div>
            </section>

            {/* SEARCH TOOLBAR */}

            <section className="documents-toolbar">
                <div className="documents-search">
                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search documents..."
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                    />
                </div>

                <button
                    className="documents-refresh-button"
                    type="button"
                    disabled={loading}
                    onClick={loadDocuments}
                    title="Refresh documents"
                >
                    <RefreshCw
                        size={18}
                        className={loading ? "document-spin" : ""}
                    />
                </button>
            </section>

            {/* DOCUMENT LIST */}

            {loading ? (
                <div className="documents-empty">
                    <RefreshCw
                        size={30}
                        className="document-spin"
                    />

                    <h3>Loading documents...</h3>
                </div>
            ) : filteredDocuments.length === 0 ? (
                <div className="documents-empty">
                    <div className="documents-empty-icon">
                        <FileUp size={31} />
                    </div>

                    <h3>
                        {search
                            ? "No matching documents"
                            : "Your document library is empty"}
                    </h3>

                    <p>
                        {search
                            ? "Try searching with another document title."
                            : "Upload a PDF or Word document to start building your personal knowledge library."}
                    </p>

                    {!search && (
                        <button
                            className="document-upload-button"
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <Upload size={16} />
                            Upload First Document
                        </button>
                    )}
                </div>
            ) : (
                <section className="documents-grid">
                    {filteredDocuments.map((doc) => (
                        <article
                            className="document-card"
                            key={doc.id}
                        >
                            <div className="document-card-top">
                                <div className="document-card-icon">
                                    <File size={22} />
                                </div>

                                <button
                                    className="document-delete-button"
                                    type="button"
                                    title="Delete document"
                                    onClick={() => handleDelete(doc.id)}
                                >
                                    <Trash2 size={17} />
                                </button>
                            </div>

                            <h3>{doc.title}</h3>

                            <p className="document-card-filename">
                                {doc.filename || "Uploaded document"}
                            </p>

                            <div className="document-card-footer">
                                <span>
                                    <FileText size={13} />
                                    Document
                                </span>

                                <button
                                    type="button"
                                    onClick={() => handlePreview(doc.id)}
                                    disabled={previewLoading}
                                >
                                    <Eye size={15} />
                                    Preview
                                </button>
                            </div>
                        </article>
                    ))}
                </section>
            )}

            {/* DOCUMENT PREVIEW MODAL */}

            {selectedDocument && (
                <div
                    className="document-preview-overlay"
                    onClick={() => setSelectedDocument(null)}
                >
                    <section
                        className="document-preview-modal"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <header className="document-preview-header">
                            <div>
                                <span>DOCUMENT PREVIEW</span>
                                <h2>{selectedDocument.title}</h2>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedDocument(null)}
                            >
                                <X size={20} />
                            </button>
                        </header>

                        <div className="document-preview-content">
                            {selectedDocument.extracted_text}
                        </div>
                    </section>
                </div>
            )}

            {previewLoading && (
                <div className="document-preview-loading">
                    Opening document...
                </div>
            )}

        </main>
    );
}

export default Documents;
