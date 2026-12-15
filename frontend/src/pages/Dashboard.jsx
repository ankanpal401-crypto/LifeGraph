
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Brain,
  FileText,
  Network,
  Search,
  Clock3,
  ArrowUpRight,
  Plus,
  Database,
  Sparkles,
} from "lucide-react";

import { getMemories } from "../services/api";

function Dashboard({ onOpenDocuments }) {
  const navigate = useNavigate();

  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadMemories = async () => {
      try {
        setError("");

        const data = await getMemories();
        setMemories(data.memories || []);
      } catch (err) {
        console.error("Dashboard memory error:", err);
        setError("Unable to load memories. Check your backend.");
      } finally {
        setLoading(false);
      }
    };

    loadMemories();
  }, []);

  const openNewMemory = () => {
    navigate("/memories", {
      state: { openForm: true },
    });
  };

  const openMemories = () => {
    navigate("/memories");
  };

  const stats = [
    {
      label: "Total Memories",
      value: memories.length,
      icon: Brain,
      color: "#9b8cff",
    },
    {
      label: "Documents",
      value: memories.filter(
        (memory) => memory.source_type === "document"
      ).length,
      icon: FileText,
      color: "#56c8e8",
    },
    {
      label: "Knowledge Nodes",
      value: 0,
      icon: Network,
      color: "#55d6a5",
    },
    {
      label: "Local Storage",
      value: "Active",
      icon: Database,
      color: "#e8b86c",
    },
  ];

  return (
    <main className="dashboard">

      {/* DASHBOARD HEADER */}

      <header className="dashboard-header">
        <div>
          <p className="eyebrow">
            PERSONAL MEMORY INTELLIGENCE
          </p>

          <h1>Your Digital Universe</h1>

          <p className="subtitle">
            Reconnect with everything you've learned, saved and experienced.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={openNewMemory}
          type="button"
        >
          <Plus size={18} />
          New Memory
        </button>
      </header>

      {/* STATISTICS */}

      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const isDocuments = stat.label === "Documents";

          return (
            <article
              className={`stat-card ${
                isDocuments ? "documents-stat-clickable" : ""
              }`}
              key={stat.label}
              onClick={
                isDocuments ? onOpenDocuments : undefined
              }
              role={isDocuments ? "button" : undefined}
              tabIndex={isDocuments ? 0 : undefined}
              onKeyDown={
                isDocuments
                  ? (event) => {
                      if (
                        event.key === "Enter" ||
                        event.key === " "
                      ) {
                        event.preventDefault();
                        onOpenDocuments?.();
                      }
                    }
                  : undefined
              }
              aria-label={
                isDocuments ? "Open Documents page" : undefined
              }
            >
              <div className="stat-top">
                <span>{stat.label}</span>
                <Icon size={20} color={stat.color} />
              </div>

              <h2>{loading ? "—" : stat.value}</h2>

              <p>
                {isDocuments
                  ? "Click to view documents"
                  : "LifeGraph overview"}
              </p>
            </article>
          );
        })}
      </section>

      {/* MAIN DASHBOARD GRID */}

      <section className="dashboard-grid">

        {/* RECENT MEMORIES */}

        <article className="panel memories-panel">

          <div className="panel-heading">
            <div>
              <p className="eyebrow">
                YOUR COLLECTION
              </p>

              <h2>Recent Memories</h2>
            </div>

            <button
              className="icon-button"
              aria-label="View all memories"
              onClick={openMemories}
              type="button"
            >
              <Search size={19} />
            </button>
          </div>

          {loading ? (
            <p className="empty-message">
              Loading memories...
            </p>
          ) : error ? (
            <p className="error-message">
              {error}
            </p>
          ) : memories.length === 0 ? (
            <div className="empty-message">
              <p>
                No memories yet. Create your first memory to get started.
              </p>

              <button
                className="primary-button"
                onClick={openNewMemory}
                type="button"
              >
                <Plus size={16} />
                Create Memory
              </button>
            </div>
          ) : (
            <div className="memory-list">
              {memories.slice(0, 5).map((memory) => (
                <div
                  className="memory-item"
                  key={memory.id ?? memory.memory_id}
                  onClick={openMemories}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      openMemories();
                    }
                  }}
                >
                  <div className="memory-icon">
                    <Brain size={19} />
                  </div>

                  <div className="memory-info">
                    <h3>{memory.title}</h3>

                    <p>{memory.content}</p>

                    <span>
                      {memory.source_type || "Memory"}
                    </span>
                  </div>

                  <ArrowUpRight
                    size={18}
                    className="memory-arrow"
                  />
                </div>
              ))}
            </div>
          )}

        </article>

        {/* MEMORY UNIVERSE */}

        <article className="panel graph-panel">

          <div className="panel-heading">
            <div>
              <p className="eyebrow">
                CONNECTED KNOWLEDGE
              </p>

              <h2>Memory Universe</h2>
            </div>

            <Network size={21} color="#a99aff" />
          </div>

          <div className="graph-preview">

            <div className="graph-orbit orbit-one" />
            <div className="graph-orbit orbit-two" />

            <div className="graph-node node-center">
              <Brain size={27} />
            </div>

            <div className="graph-node node-one">
              <FileText size={17} />
            </div>

            <div className="graph-node node-two">
              <Sparkles size={17} />
            </div>

            <div className="graph-node node-three">
              <Database size={17} />
            </div>

          </div>

          <div className="graph-footer">
            <span>Knowledge graph preview</span>

            <span className="coming-soon">
              Advanced graph coming soon
            </span>
          </div>

        </article>

      </section>

      {/* BOTTOM INFORMATION PANEL */}

      <section className="bottom-panel panel">

        <div className="bottom-icon">
          <Clock3 size={22} />
        </div>

        <div>
          <h3>Your memory journey starts here</h3>

          <p>
            LifeGraph brings your scattered digital knowledge together
            in one private, searchable space.
          </p>
        </div>

      </section>

    </main>
  );
}

export default Dashboard;
