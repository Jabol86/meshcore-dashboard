"""Constants for MeshCore Dashboard."""

DOMAIN = "meshcore_dashboard"
VERSION = "1.7.15"
PANEL_PATH = "meshcore-dashboard"
STATIC_URL = "/meshcore_dashboard_static"
STORAGE_KEY = "meshcore_dashboard.messages"
DEFAULTS = {
    "title": "MeshCore",
    "archive_enabled": True,
    "archive_days": 7,
    "archive_limit": 5000,
}
