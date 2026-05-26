# Simple Digital Signage

A lightweight digital signage application built with Node.js and Express. Manage multiple TV displays from a single admin panel — upload videos, organize playlists, and stream content to any screen via browser.

## Features

- **TV Groups** – Create separate playlists for different screens/locations
- **Video Upload** – Upload videos up to 100MB directly through the browser
- **Drag & Drop Reordering** – Rearrange playlist order with drag and drop
- **Auto-Rotation** – Videos play in sequence and loop automatically
- **Live Display** – Each group gets a unique URL to open on any TV or screen
- **Copy Display Link** – Instantly share display URLs to any device
- **Auto-Refresh** – Display pages poll for new content every 30 seconds

## Tech Stack

- **Backend:** Node.js, Express.js
- **File Uploads:** Multer
- **Frontend:** Vanilla JavaScript, Tailwind CSS
- **Storage:** JSON file-based data store

## Getting Started

### Prerequisites

- Node.js >= 10.16.0

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/johnniboi/SimpleDigitalSignage.git
   cd SimpleDigitalSignage
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run the app**
   ```bash
   # Development (auto-restart on changes)
   npm run dev

   # Production
   npm start
   ```

4. Open your browser and go to `http://localhost:3000`

## Usage

### Admin Panel — `http://localhost:3000`

1. Click **New** to create a TV group (e.g. "Lobby TV", "Break Room")
2. Select a group and upload video files to its playlist
3. Drag and drop videos to reorder them
4. Click **Open** to launch the display in a new tab, or **Copy Link** to share it

### Display Page — `http://localhost:3000/display/:groupId`

- Open this URL on any TV, monitor, or device with a browser
- Videos play automatically in sequence and loop
- The page refreshes its playlist every 30 seconds to pick up changes

## Project Structure

```
├── public/
│   ├── admin.html        # Admin panel UI
│   ├── display.html      # TV display page
│   └── uploads/          # Uploaded video files (auto-created)
├── data/
│   └── signage-data.json # Groups and playlist data (auto-created)
├── server.js             # Express server and API routes
└── package.json
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/data` | Get all groups and videos |
| POST | `/api/data` | Save all groups and videos |
| GET | `/api/group/:groupId` | Get a specific group |
| POST | `/api/groups` | Create a new group |
| DELETE | `/api/groups/:groupId` | Delete a group and its videos |
| POST | `/api/upload-content` | Upload a video file |
| DELETE | `/api/video/:groupId/:videoId` | Delete a video from a group |

## Notes

- Video files are stored in `public/uploads/`
- Playlist order and group data are stored in `data/signage-data.json`
- Both directories are created automatically on first run
- Deleting a group permanently removes all its video files from disk

## License

MIT