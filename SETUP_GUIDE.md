# 🎓 Certificate Generator - Setup & Usage Guide

## 📋 Overview

This is a **React-based Certificate Generator** that allows you to:
- Upload a certificate template (JPG/PNG)
- Add participant names
- Customize text (font, size, color, position)
- Generate and download personalized certificates as PDF
- Batch download all certificates as ZIP

## 🛠️ Installation

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Step 1: Install Dependencies

```bash
npm install
```

This will install all required packages:
- **react** - UI framework
- **html2canvas** - Convert HTML/DOM to canvas
- **jspdf** - Generate PDF files
- **jszip** - Create ZIP archives
- **vite** - Fast build tool

### Step 2: Start Development Server

```bash
npm run dev
```

The application will open at `http://localhost:5173`

### Step 3: Build for Production

```bash
npm run build
```

## 📁 Project Structure

```
certificate-generator/
├── index.html              # HTML entry point
├── main.jsx               # React entry point
├── package.json           # Dependencies
├── vite.config.js         # Build configuration (optional)
├── CertificateApp.jsx     # Main React component
└── CertificateApp.css     # Styling
```

## 🎯 How It Works

### 1. **Upload Certificate Template**
   - Click "Choose Template"
   - Select a JPG or PNG image (your certificate design)
   - The template will appear in the preview

### 2. **Add Participant Names**
   - Type a name in the input field
   - Press Enter or click "+ Add"
   - The name appears in the "Participants List"

### 3. **Customize Text**
   - Select a participant from the list
   - Adjust:
     - Font Family (Arial, Georgia, etc.)
     - Font Size (24-120px)
     - Font Color (using color picker)
     - Bold/Normal weight

### 4. **Position the Text**
   - Drag the name on the preview area
   - The dashed box shows where the name will appear
   - Position it exactly where needed

### 5. **Download**
   - **Download Selected**: PDF of one certificate
   - **Download All (ZIP)**: All certificates as a ZIP file

## 💡 Key Features

### ✨ Real-time Preview
- See exactly how the certificate looks as you make changes
- Drag-and-drop positioning

### 🎨 Customization Options
- Font families: Arial, Georgia, Times New Roman, Courier, Verdana, Comic Sans
- Font sizes: 24px to 120px
- Any color via color picker
- Bold text option

### 📥 Download Options
- Individual PDF download
- Batch ZIP download for all participants

### 🔄 Bulk Adding Participants
(Can be extended) Currently supports one-by-one, but can add CSV upload feature

## 🔧 Advanced Features

### Adding CSV/Bulk Upload
To add bulk participant upload, add this function:

```javascript
const handleBulkUpload = (e) => {
  const file = e.target.files[0];
  const reader = new FileReader();
  reader.onload = (event) => {
    const text = event.target.result;
    const names = text.split('\n').filter(n => n.trim());
    const newParticipants = names.map((name, index) => ({
      id: Date.now() + index,
      name: name.trim(),
      position: { x: 50, y: 50 }
    }));
    setParticipants([...participants, ...newParticipants]);
  };
  reader.readAsText(file);
};
```

### PDF Customization
You can extend the PDF generation to include:
- Multiple text fields (Name, Date, Course)
- Different positioning for each field
- QR codes
- Watermarks
- Digital signatures

## 🚀 Deployment Options

### Option 1: Netlify (Recommended)
```bash
npm run build
# Push to GitHub, connect to Netlify
```

### Option 2: Vercel
```bash
npm run build
# Connect to Vercel via GitHub
```

### Option 3: Traditional Server
```bash
npm run build
# Copy `dist/` folder to your web server
```

## 📱 Browser Compatibility

- ✅ Chrome (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Edge (latest)

## 🛡️ Security Notes

- All processing happens in the browser (no server uploads)
- Templates are not stored
- Certificates are generated locally

## 🐛 Troubleshooting

### Certificate text not showing in PDF
- Ensure the text position is within the template bounds
- Try a larger font size
- Check that the color contrast is good

### Download not working
- Check browser console for errors
- Ensure pop-ups are not blocked
- Try a different browser

### Template image not loading
- Ensure image format is JPG/PNG
- Check file size (should be < 10MB)
- Try converting PDF to JPG first

## 🎓 Example Use Cases

1. **Event Certificates** - Conference attendance certificates
2. **Course Completion** - Online course certificates
3. **Award Certificates** - Achievement/participation awards
4. **Diploma Distribution** - Batch diploma printing
5. **Contest Certificates** - Competition winners

## 🔄 Future Enhancements

- [ ] Multiple text fields per certificate
- [ ] CSV/Excel bulk import
- [ ] Template library/gallery
- [ ] Digital signature support
- [ ] Certificate validation/QR codes
- [ ] Dark mode
- [ ] Internationalization (i18n)
- [ ] Database integration
- [ ] Email delivery
- [ ] Mobile app version

## 📞 Support

For issues or feature requests, please check:
1. Browser console (F12) for errors
2. Network tab to see file uploads
3. Local storage for cached data

## 📄 License

MIT License - Feel free to use for personal or commercial projects

## 🙏 Credits

Built with:
- React - UI framework
- HTML2Canvas - DOM to image conversion
- jsPDF - PDF generation
- JSZip - ZIP file creation
- Vite - Build tool

---

**Happy Certificate Generating! 🎓✨**
