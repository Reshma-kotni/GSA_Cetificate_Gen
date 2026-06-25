import React, { useState, useRef } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import JSZip from 'jszip';
import Papa from 'papaparse';
import './CertificateApp.css';

/**
 * Advanced Certificate Generator Component
 * 
 * Features:
 * - Upload certificate template (JPG/PNG)
 * - Add participants (single, CSV, or bulk paste)
 * - Customize text styling
 * - Drag-to-position text
 * - Generate individual or batch PDFs
 * - Download as ZIP
 */

export default function CertificateAppAdvanced() {
  const [templateImage, setTemplateImage] = useState(null);
  const [templateDimensions, setTemplateDimensions] = useState({ width: 0, height: 0 });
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
  const [bulkText, setBulkText] = useState('');
  const [showBulkInput, setShowBulkInput] = useState(false);
  const certificateRef = useRef(null);
  const fileInputRef = useRef(null);
  const csvInputRef = useRef(null);

  // Handle template upload
  const handleTemplateUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          setTemplateImage(event.target.result);
          setTemplateDimensions({ width: img.width, height: img.height });
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  // Add single participant
  const addParticipant = () => {
    if (currentName.trim()) {
      const newParticipant = {
        id: Date.now(),
        name: currentName.trim(),
        position: { x: 50, y: 50 }
      };
      setParticipants([...participants, newParticipant]);
      setCurrentName('');
      setSelectedParticipant(newParticipant.id);
    }
  };

  // Handle CSV upload
  const handleCSVUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      Papa.parse(file, {
        complete: (results) => {
          const newParticipants = results.data
            .filter(row => row[0] && row[0].trim())
            .map((row, idx) => ({
              id: Date.now() + idx,
              name: row[0].trim(),
              email: row[1] ? row[1].trim() : '',
              position: { x: 50, y: 50 }
            }));
          setParticipants([...participants, ...newParticipants]);
        }
      });
    }
  };

  // Handle bulk paste
  const addBulkParticipants = () => {
    const names = bulkText
      .split('\n')
      .map(n => n.trim())
      .filter(n => n.length > 0);

    const newParticipants = names.map((name, idx) => ({
      id: Date.now() + idx,
      name: name,
      position: { x: 50, y: 50 }
    }));

    setParticipants([...participants, ...newParticipants]);
    setBulkText('');
    setShowBulkInput(false);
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
    const newX = Math.max(0, Math.min(e.clientX - rect.left - dragOffset.x, rect.width - 200));
    const newY = Math.max(0, Math.min(e.clientY - rect.top - dragOffset.y, rect.height - 100));

    setTextPosition({ x: newX, y: newY });
  };

  const handleMouseUp = () => {
    if (dragging && selectedParticipant) {
      const updatedParticipants = participants.map(p =>
        p.id === selectedParticipant
          ? { ...p, position: textPosition }
          : p
      );
      setParticipants(updatedParticipants);
    }
    setDragging(false);
  };

  // Generate PDF for a certificate
  const generateCertificatePDF = async (participantName, position) => {
    const element = certificateRef.current;
    if (!element) return null;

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

      pdf.addImage(imgData, 'PNG', 0, 0, 
        pdf.internal.pageSize.getWidth(), 
        pdf.internal.pageSize.getHeight()
      );
      
      return pdf;
    } catch (error) {
      console.error('PDF generation error:', error);
      return null;
    }
  };

  // Download single certificate
  const downloadSingleCertificate = async () => {
    const participant = participants.find(p => p.id === selectedParticipant);
    if (!participant) return;

    setIsLoading(true);
    const pdf = await generateCertificatePDF(participant.name, participant.position);
    if (pdf) {
      pdf.save(`${participant.name.replace(/\s+/g, '_')}_Certificate.pdf`);
    }
    setIsLoading(false);
  };

  // Batch download all certificates
  const downloadAllCertificates = async () => {
    if (participants.length === 0) return;

    setIsLoading(true);
    try {
      const zip = new JSZip();
      
      for (const participant of participants) {
        setSelectedParticipant(participant.id);
        setTextPosition(participant.position);
        
        // Small delay to ensure state updates
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const pdf = await generateCertificatePDF(participant.name, participant.position);
        if (pdf) {
          const pdfBlob = pdf.output('blob');
          const fileName = `${participant.name.replace(/\s+/g, '_')}_Certificate.pdf`;
          zip.file(fileName, pdfBlob);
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
      alert('Error downloading certificates. Please try again.');
    }
    setIsLoading(false);
  };

  // Delete participant
  const deleteParticipant = (id) => {
    setParticipants(participants.filter(p => p.id !== id));
    if (selectedParticipant === id) {
      setSelectedParticipant(participants.length > 0 ? participants[0].id : null);
    }
  };

  // Reset everything
  const handleReset = () => {
    if (window.confirm('Are you sure? This will clear all data.')) {
      setTemplateImage(null);
      setParticipants([]);
      setCurrentName('');
      setSelectedParticipant(null);
      setTextPosition({ x: 0, y: 0 });
    }
  };

  // Export participants as CSV
  const exportParticipantsCSV = () => {
    const csv = ['Name\n', ...participants.map(p => p.name)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'participants.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="certificate-app">
      <header className="app-header">
        <h1>🎓 Advanced Certificate Generator</h1>
        <p>Professional certificate generation with batch processing</p>
      </header>

      <div className="app-container">
        {/* Left Panel */}
        <div className="left-panel">
          {/* Template Upload */}
          <section className="section">
            <h2>1. Upload Certificate Template</h2>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleTemplateUpload}
              accept="image/jpeg,image/png"
              className="file-input"
              id="file-input"
            />
            <label htmlFor="file-input" className="upload-btn">
              📤 Choose Template (JPG/PNG)
            </label>
            {templateImage && <p className="success">✓ Template uploaded</p>}
          </section>

          {/* Participant Management */}
          {templateImage && (
            <>
              <section className="section">
                <h2>2. Add Participants</h2>
                
                <div className="input-group">
                  <input
                    type="text"
                    value={currentName}
                    onChange={(e) => setCurrentName(e.target.value)}
                    onKeyPress={handleNameInputKeyPress}
                    placeholder="Enter name"
                    className="text-input"
                  />
                  <button onClick={addParticipant} className="btn btn-primary">
                    + Add
                  </button>
                </div>

                <button
                  onClick={() => setShowBulkInput(!showBulkInput)}
                  className="btn btn-secondary"
                  style={{ width: '100%', marginTop: '10px' }}
                >
                  {showBulkInput ? '✕ Close Bulk Input' : '+ Bulk Add'}
                </button>

                {showBulkInput && (
                  <div className="bulk-input-section">
                    <textarea
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      placeholder="Paste names (one per line)&#10;or upload CSV..."
                      className="bulk-textarea"
                    />
                    <div className="bulk-buttons">
                      <button onClick={addBulkParticipants} className="btn btn-primary">
                        Add All
                      </button>
                      <input
                        type="file"
                        ref={csvInputRef}
                        onChange={handleCSVUpload}
                        accept=".csv"
                        className="file-input"
                        id="csv-input"
                      />
                      <label htmlFor="csv-input" className="btn btn-primary" style={{ marginBottom: 0 }}>
                        Upload CSV
                      </label>
                    </div>
                  </div>
                )}
              </section>

              {/* Participants List */}
              {participants.length > 0 && (
                <section className="section">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2>Participants ({participants.length})</h2>
                    <button
                      onClick={exportParticipantsCSV}
                      className="btn btn-small"
                      style={{ padding: '5px 10px', fontSize: '0.8em' }}
                    >
                      📊 Export
                    </button>
                  </div>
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
                        <div>
                          <span>{p.name}</span>
                          {p.email && <small>{p.email}</small>}
                        </div>
                        <button
                          className="btn-remove"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteParticipant(p.id);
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
                    <select
                      value={fontFamily}
                      onChange={(e) => setFontFamily(e.target.value)}
                      className="control-input"
                    >
                      <option>Arial</option>
                      <option>Georgia</option>
                      <option>Times New Roman</option>
                      <option>Courier New</option>
                      <option>Verdana</option>
                      <option>Comic Sans MS</option>
                      <option>Impact</option>
                      <option>Trebuchet MS</option>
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
                      Bold Text
                    </label>
                  </div>

                  <p className="hint">💡 Drag the name on the preview to reposition it</p>
                </section>
              )}

              {/* Download Section */}
              <section className="section">
                <h2>4. Download</h2>
                <button
                  onClick={downloadSingleCertificate}
                  disabled={!selectedParticipant || isLoading}
                  className="btn btn-success"
                  title="Download selected participant's certificate"
                >
                  📥 Download Selected
                </button>
                <button
                  onClick={downloadAllCertificates}
                  disabled={participants.length === 0 || isLoading}
                  className="btn btn-success"
                  title="Download all certificates as ZIP"
                >
                  📦 Download All (ZIP)
                </button>
                {isLoading && <p className="loading">⏳ Processing...</p>}
              </section>

              <button onClick={handleReset} className="btn btn-danger">
                🔄 Reset All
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
              <p className="preview-hint">
                {selectedParticipant 
                  ? '👆 Drag the name to position it on the certificate' 
                  : '👆 Select a participant to begin'}
              </p>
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
