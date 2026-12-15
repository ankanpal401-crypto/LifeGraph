
import { useEffect, useState } from "react";

import {
    Search,
    Bell,
    Command,
    X,
    CheckCheck,
    Trash2,
    RefreshCw,
    Inbox
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

import {
    getNotifications,
    getUnreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    deleteAllNotifications
} from "../services/api";


function formatNotificationDate(dateValue) {
    if (!dateValue) return "";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleString([], {
        dateStyle: "medium",
        timeStyle: "short"
    });
}


function Topbar({ activePage, setActivePage, onGlobalSearch }) {
    const { user } = useAuth();
    const [globalSearch, setGlobalSearch] = useState("");

    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const userEmail =
        user?.name ||
        user?.username ||
        user?.email ||
        "User";

    const displayName = userEmail.split(/[\s@]/)[0];
    const avatarLetter = userEmail.charAt(0).toUpperCase();


    // LOAD NOTIFICATIONS
    const loadNotifications = async function() {
        setLoading(true);
        setError("");

        try {
            const results = await Promise.all([
                getNotifications(),
                getUnreadNotificationCount()
            ]);

            setNotifications(
                results[0]?.notifications || []
            );

            setUnreadCount(
                results[1]?.unread_count || 0
            );

        } catch (err) {
            console.error("Notification loading failed:", err);

            setError(
                "Unable to load notifications. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };


    // LOAD NOTIFICATIONS WHEN TOPBAR MOUNTS
    useEffect(() => {
        loadNotifications();

        const interval = setInterval(() => {
            loadNotifications();
        }, 30000);

        return () => clearInterval(interval);
    }, []);


    // MARK ONE NOTIFICATION AS READ
    const handleMarkRead = async function(notificationId) {
        try {
            await markNotificationRead(notificationId);
            await loadNotifications();

        } catch (err) {
            console.error("Could not mark notification as read:", err);
            setError("Could not update notification.");
        }
    };


    // MARK ALL AS READ
    const handleMarkAllRead = async function() {
        try {
            await markAllNotificationsRead();
            await loadNotifications();

        } catch (err) {
            console.error("Could not mark all as read:", err);
            setError("Could not update notifications.");
        }
    };


    // DELETE ONE NOTIFICATION
    const handleDelete = async function(notificationId) {
        try {
            await deleteNotification(notificationId);
            await loadNotifications();

        } catch (err) {
            console.error("Could not delete notification:", err);
            setError("Could not delete notification.");
        }
    };


    // DELETE ALL NOTIFICATIONS
    const handleDeleteAll = async function() {
        if (notifications.length === 0) return;

        try {
            await deleteAllNotifications();
            await loadNotifications();

        } catch (err) {
            console.error("Could not clear notifications:", err);
            setError("Could not clear notifications.");
        }
    };


    // OPEN A SUPPORTED WORKSPACE PAGE FROM A NOTIFICATION LINK
    const handleNotificationClick = async function(notification) {
        if (!notification.is_read) {
            await handleMarkRead(notification.id);
        }

        const pageMap = {
            "/overview": "Overview",
            "/memories": "Memories",
            "/documents": "Documents",
            "/knowledge-graph": "Knowledge Graph",
            "/timeline": "Timeline",
            "/settings": "Settings"
        };

        const targetPage = pageMap[
            (notification.link || "").toLowerCase()
        ];

        if (targetPage) {
            setActivePage(targetPage);
            setIsOpen(false);
        }
    };


    return (
        <header className="topbar">

            {/* BREADCRUMB */}

            <div className="breadcrumb">

                <button
                    type="button"
                    className="breadcrumb-workspace"
                    onClick={() => setActivePage("Overview")}
                >
                    Workspace
                </button>

                <span>/</span>

                <strong>{activePage || "Overview"}</strong>

            </div>


            <div className="topbar-actions">

                {/* GLOBAL SEARCH */}

        <div className="global-search">

          <Search size={17} />

            <input
              type="text"
              placeholder="Search your memories..."
              value={globalSearch}
              onChange={(event) => setGlobalSearch(event.target.value)}
              onKeyDown={(event) => {
                 if (event.key === "Enter" && globalSearch.trim()) {
                    onGlobalSearch(globalSearch.trim());
                    setGlobalSearch("");
               }
            }}
            aria-label="Search your memories"
        />

            <kbd>
              <Command size={11} /> K
            </kbd>

      </div>


                {/* NOTIFICATION BUTTON AND DROPDOWN */}

                <div className="notification-wrapper">

                    <button
                        type="button"
                        className="notification-button"
                        aria-label="Notifications"
                        aria-expanded={isOpen}
                        onClick={() => {
                            const nextState = !isOpen;
                            setIsOpen(nextState);

                            if (nextState) {
                                loadNotifications();
                            }
                        }}
                    >

                        <Bell size={19} />

                        {unreadCount > 0 && (
                            <span className="notification-count">
                                {unreadCount > 99 ? "99+" : unreadCount}
                            </span>
                        )}

                    </button>


                    {isOpen && (

                        <div className="notification-panel">

                            {/* PANEL HEADER */}

                            <div className="notification-panel-header">

                                <div>
                                    <h3>Notifications</h3>

                                    <p>
                                        {unreadCount} unread notifications
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    className="notification-close"
                                    aria-label="Close notifications"
                                    onClick={() => setIsOpen(false)}
                                >
                                    <X size={17} />
                                </button>

                            </div>


                            {/* ACTIONS */}

                            <div className="notification-toolbar">

                                <button
                                    type="button"
                                    onClick={loadNotifications}
                                    disabled={loading}
                                >
                                    <RefreshCw size={13} />
                                    Refresh
                                </button>

                                <button
                                    type="button"
                                    onClick={handleMarkAllRead}
                                    disabled={unreadCount === 0 || loading}
                                >
                                    <CheckCheck size={13} />
                                    Mark all read
                                </button>

                            </div>


                            {/* ERROR */}

                            {error && (
                                <div className="notification-error">
                                    {error}
                                </div>
                            )}


                            {/* LOADING */}

                            {loading && notifications.length === 0 && (
                                <div className="notification-empty">
                                    <RefreshCw size={22} />
                                    <p>Loading notifications...</p>
                                </div>
                            )}


                            {/* EMPTY STATE */}

                            {!loading && notifications.length === 0 && !error && (

                                <div className="notification-empty">

                                    <Inbox size={30} />

                                    <h4>You're all caught up</h4>

                                    <p>No notifications yet.</p>

                                </div>

                            )}


                            {/* NOTIFICATION LIST */}

                            {notifications.length > 0 && (

                                <div className="notification-list">

                                    {notifications.map((notification) => (

                                        <div
                                            key={notification.id}
                                            className={
                                                "notification-item " +
                                                (!notification.is_read ? "unread" : "")
                                            }
                                        >

                                            <button
                                                type="button"
                                                className="notification-content"
                                                onClick={() =>
                                                    handleNotificationClick(notification)
                                                }
                                            >

                                                <div className="notification-item-heading">

                                                    <strong>
                                                        {notification.title}
                                                    </strong>

                                                    {!notification.is_read && (
                                                        <span className="notification-unread-dot" />
                                                    )}

                                                </div>

                                                <p>
                                                    {notification.message}
                                                </p>

                                                <span className="notification-date">
                                                    {formatNotificationDate(
                                                        notification.created_at
                                                    )}
                                                </span>

                                            </button>


                                            <div className="notification-item-actions">

                                                {!notification.is_read && (

                                                    <button
                                                        type="button"
                                                        title="Mark as read"
                                                        aria-label="Mark as read"
                                                        onClick={() =>
                                                            handleMarkRead(notification.id)
                                                        }
                                                    >
                                                        <CheckCheck size={15} />
                                                    </button>

                                                )}

                                                <button
                                                    type="button"
                                                    title="Delete notification"
                                                    aria-label="Delete notification"
                                                    onClick={() =>
                                                        handleDelete(notification.id)
                                                    }
                                                >
                                                    <Trash2 size={15} />
                                                </button>

                                            </div>

                                        </div>

                                    ))}

                                </div>

                            )}


                            {/* FOOTER */}

                            {notifications.length > 0 && (

                                <div className="notification-panel-footer">

                                    <button
                                        type="button"
                                        onClick={handleDeleteAll}
                                    >
                                        <Trash2 size={14} />
                                        Clear all notifications
                                    </button>

                                </div>

                            )}

                        </div>

                    )}

                </div>


                {/* USER PROFILE */}

                <div className="topbar-user">

                    <div className="topbar-avatar">
                        {avatarLetter}
                    </div>

                    <span className="topbar-username">
                        {displayName}
                    </span>

                </div>

            </div>

        </header>
    );
}

export default Topbar;
