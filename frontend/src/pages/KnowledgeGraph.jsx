
import { useCallback, useEffect, useMemo, useState } from "react";

import {
    ReactFlow,
    Background,
    Controls,
    MiniMap,
    Handle,
    Position,
    MarkerType,
} from "@xyflow/react";

import {
    Search,
    RefreshCw,
    X,
    Network,
    GitBranch,
    Layers3,
} from "lucide-react";

import dagre from "@dagrejs/dagre";

import "@xyflow/react/dist/style.css";
import "./KnowledgeGraph.css";

import { getGraph } from "../services/api";

// ==========================================
// GRAPH CONFIGURATION
// ==========================================

const NODE_WIDTH = 270;
const NODE_HEIGHT = 150;

const NODE_COLORS = {
    technology: "#8b5cf6",
    database: "#06b6d4",
    concept: "#10b981",
    topic: "#f97316",
};

const LEGEND_ITEMS = [
    { label: "Concept", color: NODE_COLORS.concept },
    { label: "Database", color: NODE_COLORS.database },
    { label: "Technology", color: NODE_COLORS.technology },
    { label: "Topic", color: NODE_COLORS.topic },
];

const FILTER_OPTIONS = [
    { label: "All Categories", value: "all" },
    { label: "Concept", value: "concept" },
    { label: "Database", value: "database" },
    { label: "Technology", value: "technology" },
    { label: "Topic", value: "topic" },
];

// ==========================================
// CUSTOM KNOWLEDGE NODE
// ==========================================

function KnowledgeNode({ data, selected }) {
    const color = NODE_COLORS[data.nodeType] || "#64748b";

    return (
        <div
            className={[
                "kg-node",
                selected ? "selected" : "",
                data.isDimmed ? "dimmed" : "",
                data.isHighlighted ? "highlighted" : "",
            ].filter(Boolean).join(" ")}
            style={{ "--node-color": color }}
        >
            <Handle
                type="target"
                position={Position.Top}
            />

            <div className="kg-node-type">
                {data.nodeType || "concept"}
            </div>

            <div className="kg-node-name">
                {data.label}
            </div>

            <div className="kg-node-description">
                {data.description || "No description available."}
            </div>

            <Handle
                type="source"
                position={Position.Bottom}
            />
        </div>
    );
}

const nodeTypes = {
    knowledge: KnowledgeNode,
};

// ==========================================
// AUTOMATIC GRAPH LAYOUT
// ==========================================

function getLayoutedElements(nodes, edges) {
    const dagreGraph = new dagre.graphlib.Graph();

    dagreGraph.setDefaultEdgeLabel(() => ({}));

    dagreGraph.setGraph({
        rankdir: "TB",
        nodesep: 100,
        ranksep: 140,
        edgesep: 60,
        marginx: 60,
        marginy: 60,
        ranker: "network-simplex",
    });

    nodes.forEach((node) => {
        dagreGraph.setNode(node.id, {
            width: NODE_WIDTH,
            height: NODE_HEIGHT,
        });
    });

    edges.forEach((edge) => {
        if (
            dagreGraph.hasNode(edge.source) &&
            dagreGraph.hasNode(edge.target)
        ) {
            dagreGraph.setEdge(edge.source, edge.target);
        }
    });

    if (nodes.length > 0) {
        dagre.layout(dagreGraph);
    }

    const layoutedNodes = nodes.map((node) => {
        const position = dagreGraph.node(node.id);

        return {
            ...node,
            position: {
                x: position.x - NODE_WIDTH / 2,
                y: position.y - NODE_HEIGHT / 2,
            },
        };
    });

    return {
        nodes: layoutedNodes,
        edges,
    };
}

// ==========================================
// MAIN KNOWLEDGE GRAPH
// ==========================================

function KnowledgeGraph() {
    const [graph, setGraph] = useState({
        nodes: [],
        relationships: [],
    });

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [selectedNode, setSelectedNode] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("all");

    // ======================================
    // LOAD GRAPH DATA
    // ======================================

    const loadGraph = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const response = await getGraph();

            setGraph({
                nodes: response.nodes || [],
                relationships: response.relationships || [],
            });

            setSelectedNode(null);
        } catch (err) {
            console.error("Graph loading error:", err);

            setError(
                err.response?.data?.detail ||
                "Unable to load your knowledge graph."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadGraph();
    }, [loadGraph]);

    // ======================================
    // SEARCH MATCHES
    // ======================================

    const normalizedSearch = searchQuery.trim().toLowerCase();

    const matchingNodeIds = useMemo(() => {
        if (!normalizedSearch) {
            return new Set(graph.nodes.map((node) => String(node.id)));
        }

        return new Set(
            graph.nodes
                .filter((node) => {
                    const name = (node.name || "").toLowerCase();
                    const description = (node.description || "").toLowerCase();

                    return (
                        name.includes(normalizedSearch) ||
                        description.includes(normalizedSearch)
                    );
                })
                .map((node) => String(node.id))
        );
    }, [graph.nodes, normalizedSearch]);

    // ======================================
    // CATEGORY FILTER
    // ======================================

    const filteredRawNodes = useMemo(() => {
        return graph.nodes.filter((node) => {
            const matchesCategory =
                categoryFilter === "all" ||
                (node.node_type || "concept").toLowerCase() === categoryFilter;

            return matchesCategory;
        });
    }, [graph.nodes, categoryFilter]);

    const visibleNodeIds = useMemo(() => {
        return new Set(
            filteredRawNodes.map((node) => String(node.id))
        );
    }, [filteredRawNodes]);

    // ======================================
    // BUILD VISIBLE GRAPH NODES
    // ======================================

    const flowNodes = useMemo(() => {
        return filteredRawNodes.map((node) => {
            const id = String(node.id);

            return {
                id,
                type: "knowledge",
                position: { x: 0, y: 0 },

                data: {
                    label: node.name,
                    nodeType: node.node_type || "concept",
                    description: node.description,
                    isDimmed:
                        normalizedSearch.length > 0 &&
                        !matchingNodeIds.has(id),
                    isHighlighted:
                        normalizedSearch.length > 0 &&
                        matchingNodeIds.has(id),
                },
            };
        });
    }, [
        filteredRawNodes,
        normalizedSearch,
        matchingNodeIds,
    ]);

    // ======================================
    // BUILD GRAPH CONNECTIONS
    // ======================================

    const baseEdges = useMemo(() => {
        return graph.relationships
            .filter((relationship) => {
                return (
                    visibleNodeIds.has(String(relationship.source)) &&
                    visibleNodeIds.has(String(relationship.target))
                );
            })
            .map((relationship) => ({
                id: String(relationship.id),
                source: String(relationship.source),
                target: String(relationship.target),
                type: "smoothstep",

                label: (relationship.relationship_type || "related")
                    .replaceAll("_", " "),

                relationshipType: relationship.relationship_type || "related",

                strength: relationship.strength ?? 0.5,

                animated: true,

                style: {
                    stroke: "#8b5cf6",
                    strokeWidth: Math.max(
                        1.5,
                        (relationship.strength ?? 0.5) * 3
                    ),
                },

                labelStyle: {
                    fill: "#c4b5fd",
                    fontSize: 11,
                    fontWeight: 600,
                },

                labelBgStyle: {
                    fill: "#151b2d",
                    fillOpacity: 0.95,
                },

                labelBgPadding: [7, 4],
                labelBgBorderRadius: 5,

                markerEnd: {
                    type: MarkerType.ArrowClosed,
                    color: "#8b5cf6",
                    width: 18,
                    height: 18,
                },
            }));
    }, [graph.relationships, visibleNodeIds]);

    // ======================================
    // SELECTED NODE CONNECTIONS
    // ======================================

    const selectedNodeId = selectedNode
        ? String(selectedNode.id)
        : null;

    const connectedNodeIds = useMemo(() => {
        const connected = new Set();

        if (!selectedNodeId) {
            return connected;
        }

        connected.add(selectedNodeId);

        baseEdges.forEach((edge) => {
            if (edge.source === selectedNodeId) {
                connected.add(edge.target);
            }

            if (edge.target === selectedNodeId) {
                connected.add(edge.source);
            }
        });

        return connected;
    }, [selectedNodeId, baseEdges]);

    const highlightedEdgeIds = useMemo(() => {
        if (!selectedNodeId) {
            return new Set();
        }

        return new Set(
            baseEdges
                .filter((edge) => {
                    return (
                        edge.source === selectedNodeId ||
                        edge.target === selectedNodeId
                    );
                })
                .map((edge) => edge.id)
        );
    }, [selectedNodeId, baseEdges]);

    // ======================================
    // APPLY NODE HIGHLIGHTING
    // ======================================

    const highlightedNodes = useMemo(() => {
        return flowNodes.map((node) => {
            const isConnected =
                !selectedNodeId ||
                connectedNodeIds.has(node.id);

            return {
                ...node,

                data: {
                    ...node.data,
                    isDimmed:
                        node.data.isDimmed ||
                        !isConnected,

                    isHighlighted:
                        node.data.isHighlighted ||
                        (selectedNodeId &&
                            connectedNodeIds.has(node.id) &&
                            node.id !== selectedNodeId),
                },
            };
        });
    }, [
        flowNodes,
        selectedNodeId,
        connectedNodeIds,
    ]);

    // ======================================
    // APPLY EDGE HIGHLIGHTING
    // ======================================

    const highlightedEdges = useMemo(() => {
        return baseEdges.map((edge) => {
            const isHighlighted =
                !selectedNodeId ||
                highlightedEdgeIds.has(edge.id);

            return {
                ...edge,

                animated: Boolean(
                    selectedNodeId
                        ? highlightedEdgeIds.has(edge.id)
                        : true
                ),

                style: {
                    ...edge.style,

                    stroke: isHighlighted
                        ? "#a78bfa"
                        : "#64748b",

                    strokeWidth: highlightedEdgeIds.has(edge.id)
                        ? 3
                        : 1.5,

                    opacity: isHighlighted ? 1 : 0.12,
                },

                markerEnd: {
                    ...edge.markerEnd,
                    color: isHighlighted
                        ? "#a78bfa"
                        : "#64748b",
                },
            };
        });
    }, [baseEdges, selectedNodeId, highlightedEdgeIds]);

    // ======================================
    // APPLY AUTOMATIC LAYOUT
    // ======================================

    const layoutedGraph = useMemo(() => {
        return getLayoutedElements(
            highlightedNodes,
            highlightedEdges
        );
    }, [highlightedNodes, highlightedEdges]);

    // ======================================
    // SELECTED NODE INFORMATION
    // ======================================

    const selectedNodeDetails = useMemo(() => {
        if (!selectedNodeId) {
            return null;
        }

        const originalNode = graph.nodes.find(
            (node) => String(node.id) === selectedNodeId
        );

        if (!originalNode) {
            return null;
        }

        const connections = baseEdges
            .filter((edge) => {
                return (
                    edge.source === selectedNodeId ||
                    edge.target === selectedNodeId
                );
            })
            .map((edge) => {
                const otherId =
                    edge.source === selectedNodeId
                        ? edge.target
                        : edge.source;

                const connectedNode = graph.nodes.find(
                    (node) => String(node.id) === otherId
                );

                return {
                    id: edge.id,
                    name: connectedNode?.name || "Unknown node",
                    relationship: edge.relationshipType,
                    strength: edge.strength,
                };
            });

        return {
            ...originalNode,
            connections,
        };
    }, [selectedNodeId, graph.nodes, baseEdges]);

    // ======================================
    // CLEAR FILTERS
    // ======================================

    const clearFilters = () => {
        setSearchQuery("");
        setCategoryFilter("all");
        setSelectedNode(null);
    };

    // ======================================
    // LOADING STATE
    // ======================================

    if (loading) {
        return (
            <div className="kg-state-card">
                <div className="kg-state-icon">
                    <Network size={25} />
                </div>

                <h3>Building your Knowledge Graph</h3>

                <p>
                    Loading your memories and their connections...
                </p>
            </div>
        );
    }

    // ======================================
    // MAIN UI
    // ======================================

    return (
        <div className="knowledge-graph-page">

            {/* HEADER */}

            <div className="kg-header">

                <div className="kg-heading">
                    <h1>Knowledge Graph</h1>

                    <p>
                        Explore, search, and discover connections
                        between your memories.
                    </p>
                </div>

                <div className="kg-header-stats">

                    <div className="kg-stat-card">
                        <strong>{graph.nodes.length}</strong>
                        <span>Total Nodes</span>
                    </div>

                    <div className="kg-stat-card">
                        <strong>{graph.relationships.length}</strong>
                        <span>Connections</span>
                    </div>

                </div>

            </div>

            {/* TOOLBAR */}

            <div className="kg-toolbar">

                <div className="kg-search">
                    <Search size={17} />

                    <input
                        type="text"
                        placeholder="Search nodes or descriptions..."
                        value={searchQuery}
                        onChange={(event) => {
                            setSearchQuery(event.target.value);
                        }}
                    />
                </div>

                <select
                    className="kg-filter"
                    value={categoryFilter}
                    onChange={(event) => {
                        setCategoryFilter(event.target.value);
                        setSelectedNode(null);
                    }}
                    aria-label="Filter graph by category"
                >
                    {FILTER_OPTIONS.map((option) => (
                        <option
                            key={option.value}
                            value={option.value}
                        >
                            {option.label}
                        </option>
                    ))}
                </select>

                <button
                    className="kg-refresh-button"
                    onClick={() => loadGraph(true)}
                    disabled={refreshing}
                    type="button"
                >
                    <RefreshCw
                        size={15}
                        className={refreshing ? "kg-spin" : ""}
                    />

                    {refreshing ? "Refreshing..." : "Refresh"}
                </button>

                {(searchQuery || categoryFilter !== "all" || selectedNode) && (
                    <button
                        className="kg-clear-button"
                        onClick={clearFilters}
                        type="button"
                    >
                        <X size={15} />
                        Clear
                    </button>
                )}

            </div>

            {/* ERROR MESSAGE */}

            {error && (
                <div className="kg-state-card kg-error">
                    <h3>Graph refresh failed</h3>
                    <p>{error}</p>
                </div>
            )}

            {/* LEGEND */}

            <div className="kg-legend">
                {LEGEND_ITEMS.map((item) => (
                    <div
                        className="kg-legend-item"
                        key={item.label}
                    >
                        <span
                            className="kg-legend-dot"
                            style={{ background: item.color }}
                        />

                        {item.label}
                    </div>
                ))}
            </div>

            {/* FILTER RESULT INFORMATION */}

            {graph.nodes.length > 0 && (
                <div className="kg-result-info">
                    Showing {filteredRawNodes.length} of {graph.nodes.length} nodes
                    {normalizedSearch && (
                        <> · {matchingNodeIds.size} search matches</>
                    )}
                </div>
            )}

            {/* GRAPH CANVAS */}

            {graph.nodes.length === 0 ? (

                <div className="kg-state-card">
                    <div className="kg-state-icon">
                        <Network size={25} />
                    </div>

                    <h3>Your graph is empty</h3>

                    <p>
                        Create memories containing concepts such as Python,
                        FastAPI, or MongoDB to build your graph.
                    </p>
                </div>

            ) : filteredRawNodes.length === 0 ? (

                <div className="kg-state-card">
                    <div className="kg-state-icon">
                        <Search size={25} />
                    </div>

                    <h3>No matching categories</h3>

                    <p>
                        No nodes belong to this category.
                        Try selecting another category.
                    </p>
                </div>

            ) : (

                <div className="kg-canvas-wrapper">

                    <ReactFlow
                        className="kg-canvas"
                        nodes={layoutedGraph.nodes}
                        edges={layoutedGraph.edges}
                        nodeTypes={nodeTypes}
                        fitView
                        fitViewOptions={{
                            padding: 0.2,
                            maxZoom: 1,
                        }}
                        minZoom={0.2}
                        maxZoom={1.8}
                        onNodeClick={(_, node) => {
                            setSelectedNode(node);
                        }}
                        onPaneClick={() => {
                            setSelectedNode(null);
                        }}
                    >
                        <Background
                            color="#64748b"
                            gap={25}
                            size={1}
                        />

                        <Controls />

                        <MiniMap
                            pannable
                            zoomable
                            nodeColor={(node) => {
                                return (
                                    NODE_COLORS[node.data.nodeType] ||
                                    "#64748b"
                                );
                            }}
                            maskColor="rgba(5, 8, 20, 0.65)"
                        />
                    </ReactFlow>

                </div>
            )}

            {/* SELECTED NODE DETAILS */}

            {selectedNodeDetails && (

                <div className="kg-details">

                    <div className="kg-details-header">

                        <div className="kg-details-title">
                            <span>
                                {selectedNodeDetails.node_type || "Concept"}
                            </span>

                            <h3>{selectedNodeDetails.name}</h3>
                        </div>

                        <button
                            className="kg-details-close"
                            onClick={() => setSelectedNode(null)}
                            type="button"
                            aria-label="Close node details"
                        >
                            <X size={17} />
                        </button>

                    </div>

                    <p className="kg-details-description">
                        {selectedNodeDetails.description ||
                            "No description available."}
                    </p>

                    <div className="kg-details-stats">

                        <div className="kg-detail-stat">
                            <strong>
                                {selectedNodeDetails.connections.length}
                            </strong>

                            <span>Direct Connections</span>
                        </div>

                        <div className="kg-detail-stat">
                            <strong>
                                {selectedNodeDetails.node_type || "Concept"}
                            </strong>

                            <span>Node Category</span>
                        </div>

                    </div>

                    {selectedNodeDetails.connections.length > 0 && (

                        <>
                            <h4 className="kg-connections-title">
                                <GitBranch
                                    size={15}
                                    style={{
                                        verticalAlign: "middle",
                                        marginRight: 7,
                                    }}
                                />

                                Connected Nodes
                            </h4>

                            <div className="kg-connection-list">

                                {selectedNodeDetails.connections.map((connection) => (
                                    <div
                                        className="kg-connection-chip"
                                        key={connection.id}
                                    >
                                        {connection.name}

                                        {" · "}

                                        <strong>
                                            {connection.relationship.replaceAll(
                                                "_",
                                                " "
                                            )}
                                        </strong>
                                    </div>
                                ))}

                            </div>

                        </>

                    )}

                    {selectedNodeDetails.connections.length === 0 && (
                        <p className="kg-details-description">
                            <Layers3
                                size={14}
                                style={{
                                    verticalAlign: "middle",
                                    marginRight: 6,
                                }}
                            />

                            This node currently has no direct connections.
                        </p>
                    )}

                </div>

            )}

        </div>
    );
}

export default KnowledgeGraph;
