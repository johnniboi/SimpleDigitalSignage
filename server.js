// server.js (Multi-Video with TV Groups)
const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;

// --- Setup Directories ---
const DATA_FILE = path.join(__dirname, 'data', 'signage-data.json');
const UPLOADS_DIR = path.join(__dirname, 'public', 'uploads');

// Ensure directories exist
['data', 'public', UPLOADS_DIR].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`Created directory: ${dir}`);
    }
});

// Initialize data file if it doesn't exist
if (!fs.existsSync(DATA_FILE)) {
    console.log('Creating initial data file...');
    const initialData = { 
        groups: [
            { id: 'default', name: 'Default Group', videos: [] }
        ]
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
    console.log('Data file created successfully');
}

// --- Multer Configuration for File Uploads ---
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, UPLOADS_DIR);
    },
    filename: function (req, file, cb) {
        const uniquePrefix = Date.now() + '-' + Math.random().toString(36).substring(7) + '-';
        cb(null, uniquePrefix + file.originalname); 
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 100 * 1024 * 1024 }, // 100MB max
    fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/video/)) {
            return cb(new Error('Only video files are allowed!'), false);
        }
        cb(null, true);
    }
});

// Middleware
app.use(express.json({ limit: '5mb' })); 
app.use(express.static('public'));

// --- API Routes ---

// Get all data
app.get('/api/data', (req, res) => {
    try {
        const fileContent = fs.readFileSync(DATA_FILE, 'utf8');
        let data = JSON.parse(fileContent);
        
        // Ensure groups array exists
        if (!data.groups || !Array.isArray(data.groups)) {
            data.groups = [];
        }
        
        res.json(data);
    } catch (error) {
        console.error('Error reading data:', error);
        res.status(500).json({ groups: [] });
    }
});

// Get specific group data
app.get('/api/group/:groupId', (req, res) => {
    try {
        const fileContent = fs.readFileSync(DATA_FILE, 'utf8');
        const data = JSON.parse(fileContent);
        const group = data.groups.find(g => g.id === req.params.groupId);
        
        if (!group) {
            return res.status(404).json({ error: 'Group not found' });
        }
        
        res.json(group);
    } catch (error) {
        console.error('Error reading group data:', error);
        res.status(500).json({ error: 'Failed to load group data' });
    }
});

// Save all data
app.post('/api/data', (req, res) => {
    try {
        const dataToSave = { 
            groups: req.body.groups || []
        };
        
        fs.writeFileSync(DATA_FILE, JSON.stringify(dataToSave, null, 2));
        res.json({ success: true });
    } catch (error) {
        console.error('Error saving data:', error);
        res.status(500).json({ error: 'Failed to save data', details: error.message });
    }
});

// Create new group
app.post('/api/groups', (req, res) => {
    try {
        const fileContent = fs.readFileSync(DATA_FILE, 'utf8');
        let data = JSON.parse(fileContent);
        
        // Ensure groups array exists
        if (!data.groups || !Array.isArray(data.groups)) {
            data.groups = [];
        }
        
        const newGroup = {
            id: Date.now().toString(),
            name: req.body.name || 'New Group',
            videos: []
        };
        
        data.groups.push(newGroup);
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
        
        console.log('Group created successfully:', newGroup);
        res.json({ success: true, group: newGroup });
    } catch (error) {
        console.error('Error creating group:', error);
        res.status(500).json({ error: 'Failed to create group', details: error.message });
    }
});

// Delete group
app.delete('/api/groups/:groupId', async (req, res) => {
    try {
        const fileContent = await fs.promises.readFile(DATA_FILE, 'utf8');
        const data = JSON.parse(fileContent);
        
        const groupIndex = data.groups.findIndex(g => g.id === req.params.groupId);
        
        if (groupIndex === -1) {
            return res.status(404).json({ error: 'Group not found' });
        }
        
        // Delete all videos in the group
        const group = data.groups[groupIndex];
        console.log(`Deleting group "${group.name}" with ${group.videos.length} videos`);
        
        for (const video of group.videos) {
            try {
                const fileName = path.basename(video.url);
                const filePath = path.join(UPLOADS_DIR, fileName);
                if (fs.existsSync(filePath)) {
                    await fs.promises.unlink(filePath);
                    console.log(`Deleted video file: ${fileName}`);
                } else {
                    console.warn(`Video file not found: ${fileName}`);
                }
            } catch (fileError) {
                console.error(`Failed to delete video file ${video.url}:`, fileError);
                // Continue deleting other files even if one fails
            }
        }
        
        // Remove group from data
        data.groups.splice(groupIndex, 1);
        await fs.promises.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
        
        console.log(`Group deleted successfully. Remaining groups: ${data.groups.length}`);
        res.json({ success: true });
    } catch (error) {
        console.error('Error deleting group:', error);
        res.status(500).json({ error: 'Failed to delete group', details: error.message });
    }
});

// Upload new video
app.post('/api/upload-content', upload.single('contentFile'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded.' });
    }
    
    const fileUrl = `/uploads/${req.file.filename}`;
    const originalName = req.file.originalname;
    const videoId = Date.now().toString();

    try {
        res.json({ 
            success: true, 
            video: {
                id: videoId,
                url: fileUrl,
                name: originalName
            }
        });
    } catch (error) {
        console.error('Error during video upload:', error);
        res.status(500).json({ error: 'Failed to process video upload.', details: error.message });
    }
});

// Delete specific video from a group
app.delete('/api/video/:groupId/:videoId', async (req, res) => {
    const { groupId, videoId } = req.params;
    
    try {
        const fileContent = await fs.promises.readFile(DATA_FILE, 'utf8');
        const data = JSON.parse(fileContent);
        
        const group = data.groups.find(g => g.id === groupId);
        if (!group) {
            return res.status(404).json({ error: 'Group not found.' });
        }
        
        const video = group.videos.find(v => v.id === videoId);
        if (!video) {
            return res.status(404).json({ error: 'Video not found.' });
        }

        // Delete the physical file
        const fileName = path.basename(video.url);
        const filePath = path.join(UPLOADS_DIR, fileName);

        if (fs.existsSync(filePath)) {
            await fs.promises.unlink(filePath);
            console.log(`Successfully deleted file: ${filePath}`);
        } else {
            console.warn(`File not found: ${filePath}`);
        }

        res.json({ success: true, message: `Video ${videoId} deleted.` });
    } catch (error) {
        console.error('Error during video deletion:', error);
        res.status(500).json({ error: 'Failed to delete video.', details: error.message });
    }
});

// Error handler for Multer
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        return res.status(500).json({ error: `Upload error: ${err.message}` });
    } else if (err) {
        return res.status(500).json({ error: err.message });
    }
    next();
});

// Serve pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/display/:groupId?', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'display.html'));
});

app.listen(PORT, () => {
    console.log(`🚀 Digital Signage Server running on http://localhost:${PORT}`);
});