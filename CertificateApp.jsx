import React, { useState, useRef } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import JSZip from 'jszip';
import './CertificateApp.css';

export default function CertificateApp() {
  const [templateImage, setTemplateImage] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [currentName, setCurrentName] = useState('');
  const [selectedParticipant, setSelectedParticipant] = useState(null);
  const [textPosition, setTextPosition] = useState({ x: 0, y: 0 });
  const [fontSize, setFontSize] = useState(48);
  const [fontColor, setFontColor] = useState('#000000');
  const [fontFamily, setFontFamily] = useState('Georgia');
  const [fontWeight, setFontWeight] = useState('normal');
  const [isLoading, setIsLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const certificateRef = useRef(null);
  const fileInputRef = useRef(null);

  // Handle template upload
  const handleTemplateUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setTemplateImage(event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Add single participant
  const addParticipant = () => {
    if (currentName.trim()) {
      const newParticipant = {
        id: Date.now(),
        name: currentName,
        position: { x: 50, y: 50 }
      };
      setParticipants([...participants, newParticipant]);
      setCurrentName('');
      setSelectedParticipant(newParticipant.id);
    }
  };

  // Bulk add from CSV/textarea
  const handleBulkAdd = (e) => {
    const text = e.target.value;
    // User will paste names separated by newlines
  };

  const handleNameInputKeyPress = (e) => {
    if (e.key === 'Enter') {
      addParticipant();
    }
  };

  // Handle drag positioning
  const handleMouseDown = (e) => {
    if (!selectedParticipant) return;
    setDragging(true);
    const rect = certificateRef.current.getBoundingClientRect();
    setDragOffset({
      x: e.clientX - rect.left - textPosition.x,
      y: e.clientY - rect.top - textPosition.y
    });
  };

  const handleMouseMove = (e) => {
    if (!dragging || !selectedParticipant || !certificateRef.current) return;
    const rect = certificateRef.current.getBoundingClientRect();
    const newX = e.clientX - rect.left - dragOffset.x;
    const newY = e.clientY - rect.top - dragOffset.y;
    
    setTextPosition({
      x: Math.max(0, Math.min(newX, rect.width - 200)),
      y: Math.max(0, Math.min(newY, rect.height - 100))
    });
  };

  const handleMouseUp = () => {
    setDragging(false);
    if (selectedParticipant) {
      const updatedParticipants = participants.map(p =>
        p.id === selectedParticipant
          ? { ...p, position: textPosition }
          : p
      );
      setParticipants(updatedParticipants);
    }
  };

  // Generate PDF for single certificate
  const generatePDF = async (participantName, position) => {
    const element = certificateRef.current;
    if (!element) return;

    try {
      const canvas = await html2canvas(element, {
        backgroundColor: null,
        scale: 2,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
        unit: 'mm',
        format: [canvas.width * 0.264583, canvas.height * 0.264583]
      });

      pdf.addImage(imgData, 'PNG', 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
      return { pdf, name: participantName };
    } catch (error) {
      console.error('PDF generation error:', error);
    }
  };

  // Download single certificate
  const downloadSingleCertificate = async (participantName) => {
    setIsLoading(true);
    const result = await generatePDF(participantName, textPosition);
    if (result) {
      result.pdf.save(`${participantName}-Certificate.pdf`);
    }
    setIsLoading(false);
  };

  // Batch download all certificates
  const downloadAllCertificates = async () => {
    setIsLoading(true);
    try {
      const zip = new JSZip();
      
      for (const participant of participants) {
        const result = await generatePDF(participant.name, participant.position);
        if (result) {
          const pdfBlob = result.pdf.output('blob');
          zip.file(`${participant.name}-Certificate.pdf`, pdfBlob);
        }
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Certificates.zip';
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Batch download error:', error);
    }
    setIsLoading(false);
  };

  // Reset all
  const handleReset = () => {
    setTemplateImage(null);
    setParticipants([]);
    setCurrentName('');
    setSelectedParticipant(null);
    setTextPosition({ x: 0, y: 0 });
  };

  return (
    <div className="certificate-app">
      <header className="app-header">
        <h1>🎓 Certificate Generator</h1>
        <p>Create personalized certificates in minutes</p>
      </header>

      <div className="app-container">
        {/* Left Panel - Upload & Input */}
        <div className="left-panel">
          {/* Template Upload */}
          <section className="section">
            <h2>1. Upload Certificate Template</h2>
            <input
              id="file-input"
              type="file"
              ref={fileInputRef}
              onChange={handleTemplateUpload}
              accept="image/jpeg,image/png"
              className="file-input"
            />
            <label htmlFor="file-input" className="upload-btn">
              📤 Choose Template (JPG/PNG)
            </label>
            <p className="hint">Accepted formats: JPG or PNG. Click the button above to upload your certificate template.</p>
            {templateImage && <p className="success">✓ Template uploaded</p>}
          </section>

          {/* Participant Management */}
          {templateImage && (
            <>
              <section className="section">
                <h2>2. Add Participant Names</h2>
                <div className="input-group">
                  <input
                    type="text"
                    value={currentName}
                    onChange={(e) => setCurrentName(e.target.value)}
                    onKeyPress={handleNameInputKeyPress}
                    placeholder="Enter participant name"
                    className="text-input"
                  />
                  <button onClick={addParticipant} className="btn btn-primary">
                    + Add
                  </button>
                </div>
              </section>

              {/* Participants List */}
              {participants.length > 0 && (
                <section className="section">
                  <h2>Participants List ({participants.length})</h2>
                  <div className="participants-list">
                    {participants.map((p) => (
                      <div
                        key={p.id}
                        className={`participant-item ${selectedParticipant === p.id ? 'active' : ''}`}
                        onClick={() => {
                          setSelectedParticipant(p.id);
                          setTextPosition(p.position);
                        }}
                      >
                        <span>{p.name}</span>
                        <button
                          className="btn-remove"
                          onClick={(e) => {
                            e.stopPropagation();
                            setParticipants(participants.filter(x => x.id !== p.id));
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Font Settings */}
              {selectedParticipant && (
                <section className="section">
                  <h2>3. Customize Text</h2>
                  <div className="control-group">
                    <label>Font Family</label>
                    <select value={fontFamily} onChange={(e) => setFontFamily(e.target.value)} className="control-input">
                      <option>Arial</option>
                      <option>Georgia</option>
                      <option>Times New Roman</option>
                      <option>Courier New</option>
                      <option>Verdana</option>
                      <option>Comic Sans MS</option>
                    </select>
                  </div>

                  <div className="control-group">
                    <label>Font Size: {fontSize}px</label>
                    <input
                      type="range"
                      min="24"
                      max="120"
                      value={fontSize}
                      onChange={(e) => setFontSize(Number(e.target.value))}
                      className="range-input"
                    />
                  </div>

                  <div className="control-group">
                    <label>Font Color</label>
                    <input
                      type="color"
                      value={fontColor}
                      onChange={(e) => setFontColor(e.target.value)}
                      className="color-input"
                    />
                  </div>

                  <div className="control-group">
                    <label>
                      <input
                        type="checkbox"
                        checked={fontWeight === 'bold'}
                        onChange={(e) => setFontWeight(e.target.checked ? 'bold' : 'normal')}
                      />
                      Bold
                    </label>
                  </div>

                  <p className="hint">💡 Drag the name on the preview to reposition</p>
                </section>
              )}

              {/* Download Section */}
              <section className="section">
                <h2>4. Download</h2>
                <button
                  onClick={() => downloadSingleCertificate(participants.find(p => p.id === selectedParticipant)?.name)}
                  disabled={!selectedParticipant || isLoading}
                  className="btn btn-success"
                >
                  📥 Download Selected
                </button>
                <button
                  onClick={downloadAllCertificates}
                  disabled={participants.length === 0 || isLoading}
                  className="btn btn-success"
                >
                  📦 Download All (ZIP)
                </button>
                {isLoading && <p className="loading">⏳ Processing...</p>}
              </section>

              <button onClick={handleReset} className="btn btn-danger">
                🔄 Reset
              </button>
            </>
          )}
        </div>

        {/* Right Panel - Preview */}
        <div className="right-panel">
          {templateImage ? (
            <>
              <h2>Certificate Preview</h2>
              <div
                ref={certificateRef}
                className="certificate-preview"
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
              >
                <img src={templateImage} alt="Certificate Template" />
                
                {selectedParticipant && (
                  <div
                    className="text-overlay"
                    style={{
                      left: `${textPosition.x}px`,
                      top: `${textPosition.y}px`,
                      fontSize: `${fontSize}px`,
                      color: fontColor,
                      fontFamily: fontFamily,
                      fontWeight: fontWeight,
                      cursor: dragging ? 'grabbing' : 'grab'
                    }}
                    onMouseDown={handleMouseDown}
                  >
                    {participants.find(p => p.id === selectedParticipant)?.name || 'Name'}
                  </div>
                )}
              </div>
              <p className="preview-hint">👆 Select a name and drag to position it on the certificate</p>
            </>
          ) : (
            <div className="empty-state">
              <p>📄 Upload a certificate template to get started</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
