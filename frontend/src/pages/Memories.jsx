import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  Plus,
  Search,
  BrainCircuit,
  Trash2,
  RefreshCw,
  X,
  Clock3,
  FileText,
  Tags,
  Sparkles,
  LoaderCircle,
  ArrowUpRight,
  RotateCcw,
} from "lucide-react";

import {
  getMemories,
  createMemory,
  deleteMemory,
  searchMemories,
} from "../services/api";

import "./Memories.css";

function Memories() {
  const location = useLocation();
  const navigate = useNavigate();

  const [memories, setMemories] = useState([]);
  const [search, setSearch] = useState("");

  const [searchMode, setSearchMode] = useState("keyword");
  const [semanticResults, setSemanticResults] = useState([]);
  const [semanticQuery, setSemanticQuery] = useState("");
  const [semanticLoading, setSemanticLoading] = useState(false);
  const [semanticError, setSemanticError] = useState("");
  const [semanticSearched, setSemanticSearched] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    content: "",
    topics: "",
  });

  // ==========================================
  // LOAD MEMORIES
  // ==========================================

  const loadMemories = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getMemories();

      const items =
        response?.memories ??
        response?.data?.memories ??
        response?.data ??
        response;

      setMemories(Array.isArray(items) ? items : []);

    } catch (err) {
      console.error("Memory loading error:", err);

      setError(
        "Could not load memories. Check whether the backend is running."
      );

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMemories();
  }, []);

  // ==========================================
  // HANDLE CREATE MEMORY NAVIGATION
  // ==========================================

  useEffect(() => {
    if (location.state?.openForm) {
      setError("");
      setShowForm(true);

      navigate(location.pathname, {
        replace: true,
        state: null,
      });
    }
  }, [location, navigate]);

  // ==========================================
  // GLOBAL TOPBAR MEMORY SEARCH
  // ==========================================

  useEffect(() => {
    const query = location.state?.globalMemorySearch;

    if (!query || typeof query !== "string" || !query.trim()) {
      return;
    }

    const searchQuery = query.trim();

    setSearchMode("semantic");
    setSemanticQuery(searchQuery);
    setSemanticError("");
    setSemanticResults([]);
    setSemanticSearched(false);

    // Clear navigation state to prevent duplicate searches.

    navigate(location.pathname, {
      replace: true,
      state: null,
    });

    const runGlobalSearch = async () => {
      try {
        setSemanticLoading(true);

        const response = await searchMemories(searchQuery, 10);

        setSemanticResults(
          Array.isArray(response?.results)
            ? response.results
            : []
        );

        setSemanticSearched(true);

      } catch (err) {
        console.error("Global memory search error:", err);

        setSemanticError(
          err.response?.data?.detail ||
          "AI search failed. Please try again."
        );

      } finally {
        setSemanticLoading(false);
      }
    };

    runGlobalSearch();

  }, [location, navigate]);

  // ==========================================
  // KEYWORD MEMORY SEARCH
  // ==========================================

  const filteredMemories = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    if (!keyword) return memories;

    return memories.filter((memory) => {
      const topics = Array.isArray(memory.metadata_json?.topics)
        ? memory.metadata_json.topics.join(" ")
        : "";

      return `${memory.title || ""} ${memory.content || ""} ${topics}`
        .toLowerCase()
        .includes(keyword);
    });

  }, [memories, search]);

  // ==========================================
  // AI SEMANTIC MEMORY SEARCH
  // ==========================================

  const handleSemanticSearch = async (event) => {
    event.preventDefault();

    const query = semanticQuery.trim();

    if (!query) {
      setSemanticError("Please enter something to search.");
      return;
    }

    try {
      setSemanticLoading(true);
      setSemanticError("");
      setSemanticSearched(false);
      setSemanticResults([]);

      const response = await searchMemories(query, 10);

      setSemanticResults(
        Array.isArray(response?.results)
          ? response.results
          : []
      );

      setSemanticSearched(true);

    } catch (err) {
      console.error("Semantic search error:", err);

      setSemanticError(
        err.response?.data?.detail ||
        "AI search failed. Please check your connection and login."
      );

    } finally {
      setSemanticLoading(false);
    }
  };

  // ==========================================
  // RESET SEMANTIC SEARCH
  // ==========================================

  const resetSemanticSearch = () => {
    setSemanticQuery("");
    setSemanticResults([]);
    setSemanticError("");
    setSemanticSearched(false);
  };

  // ==========================================
  // OPEN CREATE MEMORY FORM
  // ==========================================

  const openCreateForm = () => {
    setError("");

    setFormData({
      title: "",
      content: "",
      topics: "",
    });

    setShowForm(true);
  };

  // ==========================================
  // CLOSE CREATE MEMORY FORM
  // ==========================================

  const closeCreateForm = () => {
    if (saving) return;

    setShowForm(false);
    setError("");
  };

  // ==========================================
  // CREATE MEMORY
  // ==========================================

  const handleCreate = async (event) => {
    event.preventDefault();

    const title = formData.title.trim();
    const content = formData.content.trim();

    const topics = [
      ...new Set(
        formData.topics
          .split(",")
          .map((topic) => topic.trim())
          .filter(Boolean)
      ),
    ];

    if (!title || !content) {
      setError("Please enter both a title and memory content.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await createMemory({
        title,
        content,
        topics,
      });

      setFormData({
        title: "",
        content: "",
        topics: "",
      });

      setShowForm(false);

      resetSemanticSearch();

      await loadMemories();

    } catch (err) {
      console.error("Memory creation error:", err);

      setError(
        err.response?.data?.detail ||
        "Could not create memory. Please check the backend."
      );

    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // DELETE MEMORY
  // ==========================================

  const handleDelete = async (memory) => {
    const memoryId = memory.id ?? memory.memory_id;

    if (memoryId == null) {
      setError("This memory does not have a valid ID.");
      return;
    }

    if (!window.confirm("Are you sure you want to delete this memory?")) {
      return;
    }

    try {
      setError("");

      await deleteMemory(memoryId);

      setMemories((previous) =>
        previous.filter(
          (item) => (item.id ?? item.memory_id) !== memoryId
        )
      );

      setSemanticResults((previous) =>
        previous.filter((item) => item.memory_id !== memoryId)
      );

    } catch (err) {
      console.error("Memory deletion error:", err);

      setError("Could not delete this memory.");
    }
  };

  // ==========================================
  // FORMAT DATE
  // ==========================================

  const formatDate = (value) => {
    if (!value) return "Recently added";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Recently added";
    }

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // ==========================================
  // RENDER SEMANTIC SEARCH RESULTS
  // ==========================================

  const renderSemanticResults = () => {
    if (semanticLoading) {
      return (
        <div className="memory-empty">
          <LoaderCircle className="memory-loading-icon" size={30} />
          <p>Understanding your question and searching memories...</p>
        </div>
      );
    }

    if (semanticError) {
      return (
        <div className="memory-error">
          {semanticError}
        </div>
      );
    }

    if (!semanticSearched) {
      return (
        <div className="memory-empty">
          <div className="memory-empty-icon">
            <Sparkles size={34} />
          </div>

          <h3>Search by meaning</h3>

          <p>
            Ask a question or describe something you remember.
            LifeGraph will find related memories.
          </p>
        </div>
      );
    }

    if (semanticResults.length === 0) {
      return (
        <div className="memory-empty">
          <div className="memory-empty-icon">
            <Search size={34} />
          </div>

          <h3>No related memories found</h3>

          <p>Try describing your memory in a different way.</p>
        </div>
      );
    }

    return (
      <div className="memories-grid">

        {semanticResults.map((result) => (

          <article
            className="memory-card semantic-memory-card"
            key={result.memory_id}
          >

            <div className="memory-card-top">

              <div className="memory-card-icon">
                <BrainCircuit size={19} />
              </div>

              <span className="semantic-match-label">
                <Sparkles size={13} />
                AI MATCH
              </span>

            </div>

            <h3>{result.title || "Untitled Memory"}</h3>

            <p className="memory-card-content">
              {result.content || "No content available."}
            </p>

            <div className="semantic-result-footer">

              <span>
                <FileText size={14} />
                {result.source_type || "Memory"}
              </span>

              <span title="Distance-derived similarity score, not a probability">
                Match score:{" "}
                {(Number(result.similarity || 0) * 100).toFixed(1)}%
              </span>

            </div>

          </article>

        ))}

      </div>
    );
  };

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <section className="memories-page">

      {/* PAGE HEADER */}

      <div className="memories-header">

        <div>

          <div className="memories-eyebrow">
            <BrainCircuit size={15} />
            PERSONAL MEMORY ARCHIVE
          </div>

          <h1>Your Memories</h1>

          <p>
            Your knowledge, experiences and ideas — organized in one place.
          </p>

        </div>

        <button
          className="memory-create-button"
          onClick={openCreateForm}
          type="button"
        >
          <Plus size={18} />
          Create Memory
        </button>

      </div>

      {/* MEMORY STATISTICS */}

      <div className="memory-stats">

        <div className="memory-stat-card">

          <div className="memory-stat-icon">
            <BrainCircuit size={20} />
          </div>

          <div>
            <span>Total Memories</span>
            <strong>{memories.length}</strong>
          </div>

        </div>

        <div className="memory-stat-card">

          <div className="memory-stat-icon">
            <FileText size={20} />
          </div>

          <div>
            <span>Showing</span>

            <strong>
              {searchMode === "keyword"
                ? filteredMemories.length
                : semanticResults.length}
            </strong>
          </div>

        </div>

      </div>

      {/* SEARCH MODES */}

      <div className="memory-search-modes">

        <button
          type="button"
          className={
            searchMode === "keyword"
              ? "memory-mode-button active"
              : "memory-mode-button"
          }
          onClick={() => setSearchMode("keyword")}
        >
          <Search size={16} />
          Keyword Search
        </button>

        <button
          type="button"
          className={
            searchMode === "semantic"
              ? "memory-mode-button active"
              : "memory-mode-button"
          }
          onClick={() => setSearchMode("semantic")}
        >
          <Sparkles size={16} />
          AI Semantic Search
        </button>

      </div>

      {/* KEYWORD SEARCH */}

      {searchMode === "keyword" ? (

        <>

          <div className="memories-toolbar">

            <div className="memory-search">

              <Search size={18} />

              <input
                type="text"
                placeholder="Search your memories..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              {search && (
                <button
                  className="memory-clear-search"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  type="button"
                >
                  <X size={16} />
                </button>
              )}

            </div>

            <button
              className="memory-refresh-button"
              onClick={loadMemories}
              disabled={loading}
              title="Refresh memories"
              type="button"
            >
              <RefreshCw size={17} />
            </button>

          </div>

          {error && (
            <div className="memory-error">
              {error}
            </div>
          )}

          {loading ? (

            <div className="memory-empty">
              <RefreshCw className="memory-loading-icon" size={28} />
              <p>Loading your memories...</p>
            </div>

          ) : filteredMemories.length === 0 ? (

            <div className="memory-empty">

              <div className="memory-empty-icon">
                <BrainCircuit size={34} />
              </div>

              <h3>
                {search ? "No memories found" : "Your archive is waiting"}
              </h3>

              <p>
                {search
                  ? "Try another search term."
                  : "Create your first memory and start building your personal knowledge archive."}
              </p>

              {!search && (
                <button
                  className="memory-create-button"
                  onClick={openCreateForm}
                  type="button"
                >
                  <Plus size={17} />
                  Create Your First Memory
                </button>
              )}

            </div>

          ) : (

            <div className="memories-grid">

              {filteredMemories.map((memory) => {

                const topics = Array.isArray(memory.metadata_json?.topics)
                  ? memory.metadata_json.topics
                  : [];

                return (

                  <article
                    className="memory-card"
                    key={memory.id ?? memory.memory_id}
                  >

                    <div className="memory-card-top">

                      <div className="memory-card-icon">
                        <BrainCircuit size={19} />
                      </div>

                      <button
                        className="memory-delete-button"
                        onClick={() => handleDelete(memory)}
                        title="Delete memory"
                        aria-label="Delete memory"
                        type="button"
                      >
                        <Trash2 size={17} />
                      </button>

                    </div>

                    <h3>{memory.title || "Untitled Memory"}</h3>

                    <p className="memory-card-content">
                      {memory.content || "No content available."}
                    </p>

                    {topics.length > 0 && (

                      <div className="memory-topic-list">

                        <Tags size={14} />

                        {topics.map((topic, index) => (
                          <span key={`${topic}-${index}`}>
                            {topic}
                          </span>
                        ))}

                      </div>

                    )}

                    <div className="memory-card-footer">

                      <span>
                        <Clock3 size={14} />

                        {formatDate(
                          memory.created_at || memory.createdAt
                        )}
                      </span>

                      <span className="memory-status">
                        LOCAL
                      </span>

                    </div>

                  </article>

                );
              })}

            </div>

          )}

        </>

      ) : (

        /* AI SEMANTIC SEARCH */

        <div className="semantic-search-section">

          <form
            className="semantic-search-form"
            onSubmit={handleSemanticSearch}
          >

            <div className="memory-search semantic-search-input">

              <Sparkles size={19} />

              <input
                type="text"
                placeholder="Example: What technologies am I learning?"
                value={semanticQuery}
                onChange={(event) => setSemanticQuery(event.target.value)}
                maxLength={1000}
              />

              {semanticQuery && (
                <button
                  type="button"
                  className="memory-clear-search"
                  onClick={resetSemanticSearch}
                  aria-label="Clear AI search"
                >
                  <X size={16} />
                </button>
              )}

            </div>

            <button
              className="semantic-search-button"
              type="submit"
              disabled={semanticLoading || !semanticQuery.trim()}
            >

              {semanticLoading ? (
                <LoaderCircle
                  size={17}
                  className="memory-loading-icon"
                />
              ) : (
                <Search size={17} />
              )}

              {semanticLoading ? "Searching..." : "Ask LifeGraph"}

            </button>

          </form>

          <div className="semantic-search-hint">
            <Sparkles size={15} />
            Search by meaning, not just exact words.
          </div>

          {semanticSearched && !semanticError && (

            <div className="semantic-results-heading">

              <div>
                <h2>Search Results</h2>

                <p>
                  {semanticResults.length} related memories found
                </p>
              </div>

              <button
                type="button"
                className="memory-refresh-button"
                onClick={resetSemanticSearch}
                title="Clear search results"
              >
                <RotateCcw size={16} />
              </button>

            </div>

          )}

          {renderSemanticResults()}

        </div>

      )}

      {/* CREATE MEMORY MODAL */}

      {showForm && (

        <div
          className="memory-modal-overlay"
          onClick={closeCreateForm}
        >

          <div
            className="memory-modal"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="memory-modal-header">

              <div>
                <span>NEW ENTRY</span>
                <h2>Create a Memory</h2>
              </div>

              <button
                onClick={closeCreateForm}
                disabled={saving}
                aria-label="Close"
                type="button"
              >
                <X size={20} />
              </button>

            </div>

            <form onSubmit={handleCreate}>

              <label htmlFor="memory-title">
                Memory Title
              </label>

              <input
                id="memory-title"
                type="text"
                placeholder="Give your memory a title..."
                value={formData.title}
                onChange={(event) =>
                  setFormData((previous) => ({
                    ...previous,
                    title: event.target.value,
                  }))
                }
                maxLength={200}
                required
              />

              <label htmlFor="memory-content">
                Memory Content
              </label>

              <textarea
                id="memory-content"
                placeholder="Write down your thoughts, ideas or experiences..."
                rows={6}
                value={formData.content}
                onChange={(event) =>
                  setFormData((previous) => ({
                    ...previous,
                    content: event.target.value,
                  }))
                }
                required
              />

              <label htmlFor="memory-topics">
                Custom Topics
              </label>

              <input
                id="memory-topics"
                type="text"
                placeholder="Football, History, Space, Music..."
                value={formData.topics}
                onChange={(event) =>
                  setFormData((previous) => ({
                    ...previous,
                    topics: event.target.value,
                  }))
                }
              />

              <small>
                Separate topics with commas. You can enter any topic.
              </small>

              {error && (
                <div className="memory-error">
                  {error}
                </div>
              )}

              <div className="memory-modal-actions">

                <button
                  type="button"
                  className="memory-cancel-button"
                  onClick={closeCreateForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="memory-create-button"
                  disabled={saving}
                >
                  <Plus size={17} />

                  {saving ? "Saving..." : "Save Memory"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </section>
  );
}

export default Memories;