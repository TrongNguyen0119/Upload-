import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Settings, CheckCircle, XCircle, Image as ImageIcon, Save, Edit3, PenTool, Square, Circle, ArrowUpRight, Type, X, Check, Palette, UploadCloud, Plus, Trash2, Loader, Database, FolderInput, History } from 'lucide-react';

/**
 * Ứng dụng Web: Multi-Image Uploader (Smart Folder History)
 * * * Cập nhật mới:
 * 1. Tự động lưu lịch sử các thư mục đã dùng vào LocalStorage.
 * 2. Hiển thị danh sách gợi ý (Datalist) khi bấm vào ô nhập thư mục.
 */

// --- HELPER: Tạo tên file theo thời gian ---
const generateTimestampName = (index = 0) => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    return `IMG_${yyyy}${mm}${dd}_${hh}${min}${ss}_${index}`;
};

// --- HELPER: Vẽ mũi tên ---
const drawArrow = (ctx, fromx, fromy, tox, toy, color, lineWidth) => {
    const headlen = lineWidth * 3;
    const dx = tox - fromx;
    const dy = toy - fromy;
    const angle = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(fromx, fromy);
    ctx.lineTo(tox, toy);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tox - headlen * Math.cos(angle - Math.PI / 6), toy - headlen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(tox, toy);
    ctx.lineTo(tox - headlen * Math.cos(angle + Math.PI / 6), toy - headlen * Math.sin(angle + Math.PI / 6));
    ctx.fillStyle = color;
    ctx.fill();
};

// --- COMPONENT: EDITOR TOOLBAR ---
const EditorToolbar = ({ tool, setTool, color, setColor, lineWidth, setLineWidth, onSave, onCancel }) => {
    const tools = [
        { id: 'pen', icon: <PenTool className="w-5 h-5" />, label: 'Bút' },
        { id: 'rect', icon: <Square className="w-5 h-5" />, label: 'Vuông' },
        { id: 'circle', icon: <Circle className="w-5 h-5" />, label: 'Tròn' },
        { id: 'arrow', icon: <ArrowUpRight className="w-5 h-5" />, label: 'Mũi tên' },
        { id: 'text', icon: <Type className="w-5 h-5" />, label: 'Chữ' },
    ];
    const colors = ['#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FFFFFF', '#000000'];

    return (
        <div className="bg-gray-800 p-2 flex flex-col space-y-2 shadow-lg relative z-50 animate-fade-in-up border-b border-gray-700">
            <div className="flex justify-between items-center overflow-x-auto pb-1 gap-2">
                {tools.map((t) => (
                    <button key={t.id} onClick={() => setTool(t.id)} className={`p-2 rounded-lg flex flex-col items-center justify-center min-w-[50px] transition-colors ${tool === t.id ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300'}`}>{t.icon}<span className="text-[10px] mt-1">{t.label}</span></button>
                ))}
            </div>
            <div className="flex justify-between items-center gap-4 bg-gray-700/50 p-2 rounded-lg">
                <div className="flex items-center gap-1 overflow-x-auto">
                  <Palette className="w-4 h-4 text-gray-400 mr-1" />
                  {colors.map((c) => (
                      <button key={c} onClick={() => setColor(c)} style={{ backgroundColor: c }} className={`w-6 h-6 rounded-full border-2 ${color === c ? 'border-white scale-110' : 'border-transparent'}`} />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400">Nét:</span>
                    <input type="range" min="2" max="20" value={lineWidth} onChange={(e) => setLineWidth(parseInt(e.target.value))} className="w-20 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer range-sm" />
                </div>
            </div>
            <div className="flex justify-end gap-2 pt-1 border-t border-gray-700">
                <button onClick={onCancel} className="flex items-center px-3 py-2 bg-red-600/80 hover:bg-red-700 text-white rounded text-sm"><X className="w-4 h-4 mr-1" /> Hủy</button>
                <button onClick={onSave} className="flex items-center px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded text-sm"><Check className="w-4 h-4 mr-1" /> Lưu Sửa</button>
            </div>
        </div>
    );
};

// --- COMPONENT: SETTINGS ---
const SettingsModal = ({ isOpen, onClose, config, onSave }) => {
  const [formData, setFormData] = useState(config);
  const [mode, setMode] = useState(config.webhookUrl ? 'webhook' : 'token');

  useEffect(() => { setFormData(config); if(config.webhookUrl) setMode('webhook'); }, [config]);
  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 z-[60] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl w-full max-w-md p-6 shadow-2xl animate-fade-in text-gray-800">
        <h2 className="text-xl font-bold mb-4 flex items-center text-gray-800"><Settings className="w-5 h-5 mr-2" /> Cấu hình</h2>
        <div className="flex space-x-2 mb-4 bg-gray-100 p-1 rounded-lg">
            <button onClick={() => setMode('webhook')} className={`flex-1 py-2 text-sm font-medium rounded-md transition ${mode === 'webhook' ? 'bg-white shadow text-blue-600' : 'text-gray-500'}`}>Power Automate (Dễ)</button>
            <button onClick={() => setMode('token')} className={`flex-1 py-2 text-sm font-medium rounded-md transition ${mode === 'token' ? 'bg-white shadow text-blue-600' : 'text-gray-500'}`}>Graph Token (Khó)</button>
        </div>
        <div className="space-y-4">
          {mode === 'webhook' ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Webhook URL</label>
                <input type="text" name="webhookUrl" value={formData.webhookUrl || ''} onChange={handleChange} placeholder="https://prod-xx..." className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                <p className="text-xs text-gray-500 mt-1">Lưu ý: Bạn cần cập nhật lại Flow để nhận tham số folderPath.</p>
              </div>
          ) : (
              <>
                  <div><label className="block text-sm font-medium text-gray-700 mb-1">Graph Token</label><input type="password" name="accessToken" value={formData.accessToken || ''} onChange={handleChange} className="w-full p-2 border border-gray-300 rounded text-sm" /></div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-1">Folder Path Mặc định</label><input type="text" name="folderPath" value={formData.folderPath || ''} onChange={handleChange} placeholder="/SitePhotos" className="w-full p-2 border border-gray-300 rounded text-sm" /></div>
              </>
          )}
        </div>
        <div className="mt-6 flex justify-end space-x-3">
          <button onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Hủy</button>
          <button onClick={() => onSave(formData)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"><Save className="w-4 h-4 mr-2" /> Lưu</button>
        </div>
      </div>
    </div>
  );
};

// --- COMPONENT CHÍNH ---
const App = () => {
  const [images, setImages] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const [isUploadingAll, setIsUploadingAll] = useState(false);
  
  // STATE: TÊN THƯ MỤC & LỊCH SỬ
  const [targetFolder, setTargetFolder] = useState(" "); 
  const [folderHistory, setFolderHistory] = useState(() => {
      // Load lịch sử từ localStorage khi khởi động
      try {
          const saved = localStorage.getItem('sp_cam_folder_history');
          return saved ? JSON.parse(saved) : ["Báo Cáo Test", "BaoCao_Thang12", "Hình Mẫu"];
      } catch { return ["DuAn_Mau"]; }
  });

  // Hàm lưu lịch sử mới
  const addToHistory = (newFolder) => {
      if (!newFolder) return;
      setFolderHistory(prev => {
          // Xóa trùng, đưa lên đầu, giữ tối đa 10 mục
          const cleanPrev = prev.filter(f => f !== newFolder);
          const newHistory = [newFolder, ...cleanPrev].slice(0, 10);
          localStorage.setItem('sp_cam_folder_history', JSON.stringify(newHistory));
          return newHistory;
      });
  };

  const [editingId, setEditingId] = useState(null);
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#FF0000');
  const [lineWidth, setLineWidth] = useState(5);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [canvasSnapshot, setCanvasSnapshot] = useState(null);
  
  const editorCanvasRef = useRef(null);
  const contextRef = useRef(null);
  const fileInputRef = useRef(null);

  const [config, setConfig] = useState(() => {
      const savedConfig = localStorage.getItem('sp_cam_config');
      return savedConfig ? JSON.parse(savedConfig) : {
          accessToken: '',
          webhookUrl: '',
          folderPath: '',
          autoUpload: false,
      };
  });

  const saveConfig = (newConfig) => {
      setConfig(newConfig);
      localStorage.setItem('sp_cam_config', JSON.stringify(newConfig));
  };

  const handleFileSelect = (e) => {
    if (e.target.files) {
      const newImages = Array.from(e.target.files).map((file, index) => ({
        id: Math.random().toString(36).substr(2, 9),
        file: file,
        preview: URL.createObjectURL(file),
        name: generateTimestampName(index) + '.jpg',
        status: 'pending'
      }));
      setImages(prev => [...prev, ...newImages]);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (id) => {
      setImages(prev => prev.filter(img => img.id !== id));
      if (editingId === id) setEditingId(null);
  };

  const updateImageName = (id, newName) => {
      setImages(prev => prev.map(img => img.id === id ? { ...img, name: newName } : img));
  };

  const handleUploadAll = async () => {
    const pendingImages = images.filter(img => img.status === 'pending' || img.status === 'error');
    if (pendingImages.length === 0) {
        alert("Không có ảnh nào cần upload!");
        return;
    }

    if (!targetFolder.trim()) {
        alert("Vui lòng nhập tên thư mục!");
        return;
    }

    // --- LƯU THƯ MỤC VÀO LỊCH SỬ ---
    addToHistory(targetFolder.trim());

    setIsUploadingAll(true);
    setImages(prev => prev.map(img => (img.status === 'pending' || img.status === 'error') ? { ...img, status: 'uploading' } : img));

    for (const imgItem of pendingImages) {
        try {
            await uploadSingleImage(imgItem);
            setImages(prev => prev.map(img => img.id === imgItem.id ? { ...img, status: 'success' } : img));
        } catch (error) {
            console.error(`Upload failed for ${imgItem.name}:`, error);
            setImages(prev => prev.map(img => img.id === imgItem.id ? { ...img, status: 'error' } : img));
            
            if (!error.message.includes('Failed to fetch')) {
                 alert(`Lỗi: ${error.message}`);
                 break; 
            }
        }
    }
    setIsUploadingAll(false);

    setTimeout(() => {
        setImages(prev => prev.filter(img => img.status !== 'success'));
    }, 1000);
  };

  const uploadSingleImage = async (imgItem) => {
      let finalBlob = imgItem.file;

      if (imgItem.preview && imgItem.preview.startsWith('data:')) {
           try {
               const res = await fetch(imgItem.preview);
               finalBlob = await res.blob();
           } catch (e) {
               throw new Error("Lỗi xử lý ảnh trước khi upload");
           }
      }

      const reader = new FileReader();
      const base64Promise = new Promise((resolve, reject) => {
          reader.onloadend = () => resolve(reader.result);
          reader.onerror = reject;
      });
      reader.readAsDataURL(finalBlob);
      const dataUrl = await base64Promise;

      if (config.webhookUrl) {
          if (!config.webhookUrl.startsWith('http')) throw new Error("URL Webhook không hợp lệ");
          const rawBase64 = dataUrl.split(',')[1];
          
          const payload = JSON.stringify({ 
              fileName: imgItem.name, 
              fileData: rawBase64,
              folderPath: targetFolder.trim() 
          });

          try {
              const response = await fetch(config.webhookUrl, {
                  method: 'POST',
                  body: payload,
                  headers: { 'Content-Type': 'application/json' }
              });
              if (!response.ok) throw new Error(`Server Error: ${response.status}`);
          } catch (err) {
              if (err.name === 'TypeError' && err.message === 'Failed to fetch') {
                  console.warn("Auto-switch to no-cors mode");
                  await fetch(config.webhookUrl, {
                      method: 'POST',
                      mode: 'no-cors',
                      body: payload,
                      headers: { 'Content-Type': 'text/plain' }
                  });
                  return;
              }
              throw err;
          }

      } else if (config.accessToken) {
          const useFolder = targetFolder.trim() ? `/${targetFolder.trim()}` : (config.folderPath || '');
          const endpoint = `https://graph.microsoft.com/v1.0/me/drive/root:${useFolder}/${imgItem.name}:/content`;
          
          try {
              const response = await fetch(endpoint, {
                  method: 'PUT',
                  headers: { 'Authorization': `Bearer ${config.accessToken}`, 'Content-Type': 'image/jpeg' },
                  body: finalBlob
              });
              if (!response.ok) throw new Error("Graph API failed");
          } catch (err) {
               throw new Error("Lỗi Graph API: " + err.message);
          }
      } else {
          await new Promise(r => setTimeout(r, 1000));
      }
  };

  const startEditing = (id) => { setEditingId(id); setTimeout(() => initEditorCanvas(id), 100); };
  const initEditorCanvas = (id) => {
      const targetImg = images.find(img => img.id === id);
      if (!editorCanvasRef.current || !targetImg) return;
      const ctx = editorCanvasRef.current.getContext('2d');
      contextRef.current = ctx;
      const img = new Image();
      img.src = targetImg.preview;
      img.onload = () => {
          const w = img.width; const h = img.height;
          editorCanvasRef.current.width = w; editorCanvasRef.current.height = h;
          ctx.drawImage(img, 0, 0, w, h);
          ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = color; ctx.lineWidth = lineWidth;
      };
  };
  useEffect(() => { if(contextRef.current) { contextRef.current.strokeStyle = color; contextRef.current.fillStyle = color; contextRef.current.lineWidth = lineWidth; } }, [color, lineWidth]);
  const getCoords = (e) => {
      const rect = editorCanvasRef.current.getBoundingClientRect();
      const scaleX = editorCanvasRef.current.width / rect.width;
      const scaleY = editorCanvasRef.current.height / rect.height;
      const clientX = e.touches?.[0]?.clientX || e.clientX;
      const clientY = e.touches?.[0]?.clientY || e.clientY;
      return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  };
  const handleMouseDown = (e) => {
      if(tool === 'text') return;
      e.preventDefault(); const { x, y } = getCoords(e); setStartPos({ x, y }); setIsDrawing(true);
      if (tool !== 'pen') setCanvasSnapshot(contextRef.current.getImageData(0, 0, editorCanvasRef.current.width, editorCanvasRef.current.height));
      else { contextRef.current.beginPath(); contextRef.current.moveTo(x, y); }
  };
  const handleMouseMove = (e) => {
      if (!isDrawing || tool === 'text') return;
      e.preventDefault(); const { x, y } = getCoords(e); const ctx = contextRef.current;
      if (tool === 'pen') { ctx.lineTo(x, y); ctx.stroke(); }
      else {
          ctx.putImageData(canvasSnapshot, 0, 0); ctx.beginPath();
          if (tool === 'rect') { ctx.rect(startPos.x, startPos.y, x - startPos.x, y - startPos.y); ctx.stroke(); }
          else if (tool === 'circle') { const r = Math.sqrt(Math.pow(x - startPos.x, 2) + Math.pow(y - startPos.y, 2)); ctx.arc(startPos.x, startPos.y, r, 0, 2 * Math.PI); ctx.stroke(); }
          else if (tool === 'arrow') drawArrow(ctx, startPos.x, startPos.y, x, y, color, lineWidth);
      }
  };
  const handleMouseUp = (e) => { if (isDrawing && tool !== 'text') { e.preventDefault(); if(tool === 'pen') contextRef.current.closePath(); setIsDrawing(false); } };
  const handleCanvasClick = (e) => {
      if(tool === 'text') {
          const { x, y } = getCoords(e); const text = prompt("Nhập văn bản:", "");
          if(text) { contextRef.current.font = `bold ${lineWidth * 3 + 20}px Arial`; contextRef.current.fillStyle = color; contextRef.current.fillText(text, x, y); }
          setTool('pen');
      }
  }
  const saveEditing = () => { if(editorCanvasRef.current) setDisplayImage(editorCanvasRef.current.toDataURL('image/jpeg', 0.9)); setIsEditing(false); };

  const getCurrentMode = () => {
      if (config.webhookUrl) return { text: "Hệ Thống Sẵn Sàng", color: "text-green-400" };
      if (config.accessToken) return { text: "Chế độ: Graph API (Token)", color: "text-blue-400" };
      return { text: "Vui Lòng Nhập URL - Không lưu file", color: "text-yellow-500" };
  };

  const modeInfo = getCurrentMode();

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col font-sans overflow-hidden">
      <div className="bg-gray-800 p-3 flex justify-between items-center shadow-md z-40 relative">
        <div className="flex items-center space-x-2">
          <div className="bg-blue-600 p-1.5 rounded-lg"><ImageIcon className="w-4 h-4 text-white" /></div>
          <h1 className="text-md font-bold">Upload Onedrive  Dev-TN</h1>
        </div>
        {!editingId && <button onClick={() => setShowSettings(true)} className="p-1.5 bg-gray-700 rounded-full hover:bg-gray-600 transition"><Settings className="w-4 h-4" /></button>}
      </div>

      <div className="flex-1 relative flex flex-col bg-gray-950 overflow-y-auto">
        <input type="file" ref={fileInputRef} multiple accept="image/*" className="hidden" onChange={handleFileSelect} />

        {editingId ? (
            <div className="flex-1 flex flex-col relative h-full bg-black">
                <EditorToolbar tool={tool} setTool={setTool} color={color} setColor={setColor} lineWidth={lineWidth} setLineWidth={setLineWidth} onSave={saveEditing} onCancel={() => setEditingId(null)} />
                <div className="flex-1 overflow-auto flex items-center justify-center touch-none">
                     <canvas ref={editorCanvasRef} className="max-w-full max-h-full shadow-2xl border border-gray-800" onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onTouchStart={handleMouseDown} onTouchMove={handleMouseMove} onTouchEnd={handleMouseUp} onClick={handleCanvasClick} />
                </div>
            </div>
        ) : (
            <div className="p-4 pb-24">
                <div className={`text-xs text-center mb-4 ${modeInfo.color} font-medium flex items-center justify-center`}>
                    <Database className="w-3 h-3 mr-1" />
                    {modeInfo.text}
                </div>

                {/* --- MỚI: Ô NHẬP TÊN THƯ MỤC CÓ GỢI Ý (DATALIST) --- */}
                <div className="mb-4 bg-gray-800 p-3 rounded-xl border border-gray-700 shadow-md">
                    <div className="flex items-center text-sm text-gray-400 mb-2 justify-between">
                         <div className="flex items-center"><FolderInput className="w-4 h-4 mr-2" /> Lưu vào thư mục:</div>
                         {folderHistory.length > 0 && <span className="text-xs text-gray-500 italic flex items-center"><History className="w-3 h-3 mr-1"/> Đã lưu {folderHistory.length} mục</span>}
                    </div>
                    <input 
                        list="folder-history-list" // LIÊN KẾT VỚI DANH SÁCH GỢI Ý
                        type="text" 
                        value={targetFolder}
                        onChange={(e) => setTargetFolder(e.target.value)}
                        placeholder="VD: DuAn_A/BaoCao_T12"
                        className="w-full bg-gray-900 text-white p-2 rounded-lg border border-gray-600 focus:border-blue-500 outline-none text-sm"
                        autoComplete="off"
                    />
                    {/* DANH SÁCH GỢI Ý TỰ ĐỘNG */}
                    <datalist id="folder-history-list">
                        {folderHistory.map((folder, idx) => (
                            <option key={idx} value={folder} />
                        ))}
                    </datalist>
                </div>

                {images.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-[40vh] text-gray-500">
                        <ImageIcon className="w-16 h-16 mb-4 opacity-50" />
                        <p className="text-lg font-medium">Chưa có ảnh nào</p>
                        <p className="text-sm mb-6">Chọn ảnh từ thư viện hoặc chụp mới</p>
                        <button onClick={() => fileInputRef.current.click()} className="px-6 py-3 bg-blue-600 text-white rounded-full font-bold shadow-lg flex items-center hover:bg-blue-700 transition"><Plus className="w-5 h-5 mr-2" /> Thêm ảnh</button>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {images.map(img => (
                            <div key={img.id} className="flex items-center bg-gray-800 rounded-xl p-3 shadow-md border border-gray-700">
                                <div className="h-16 w-16 bg-black rounded-lg overflow-hidden relative flex-shrink-0 mr-3 border border-gray-600">
                                    <img src={img.preview} alt="preview" className="w-full h-full object-cover" />
                                    {img.status === 'success' && <div className="absolute inset-0 bg-green-500/40 flex items-center justify-center"><CheckCircle className="w-6 h-6 text-white" /></div>}
                                    {img.status === 'error' && <div className="absolute inset-0 bg-red-500/40 flex items-center justify-center"><XCircle className="w-6 h-6 text-white" /></div>}
                                    {img.status === 'uploading' && <div className="absolute inset-0 bg-black/40 flex items-center justify-center"><Loader className="w-6 h-6 text-blue-400 animate-spin" /></div>}
                                </div>
                                
                                <div className="flex-1 min-w-0">
                                    <input type="text" value={img.name} onChange={(e) => updateImageName(img.id, e.target.value)} className="w-full bg-transparent text-sm font-medium text-white border-b border-gray-700 focus:border-blue-500 outline-none pb-1 mb-1 truncate" />
                                    <div className="flex items-center justify-between">
                                        <span className={`text-xs ${img.status === 'pending' ? 'text-gray-400' : img.status === 'success' ? 'text-green-400' : img.status === 'error' ? 'text-red-400' : 'text-blue-400'}`}>
                                            {img.status === 'pending' ? 'Chờ upload' : img.status === 'success' ? 'Hoàn tất' : img.status === 'error' ? 'Lỗi' : 'Đang tải...'}
                                        </span>
                                        <div className="flex space-x-2">
                                            {img.status === 'pending' && (
                                                <button onClick={() => startEditing(img.id)} className="p-1.5 text-gray-300 bg-gray-700 rounded hover:bg-gray-600">
                                                    <Edit3 className="w-4 h-4" />
                                                </button>
                                            )}
                                            {img.status !== 'uploading' && (
                                                <button onClick={() => removeImage(img.id)} className="p-1.5 text-red-400 bg-gray-700/50 rounded hover:bg-red-900/50">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        )}
      </div>

      {!editingId && images.length > 0 && (
          <div className="bg-gray-800 p-4 border-t border-gray-700 flex justify-between items-center z-40 safe-area-bottom">
              <button onClick={() => fileInputRef.current.click()} className="p-3 bg-gray-700 rounded-full hover:bg-gray-600 transition mr-2">
                  <Plus className="w-5 h-5 text-white" />
              </button>
              
              <button onClick={handleUploadAll} disabled={isUploadingAll} className={`flex-1 flex items-center justify-center px-6 py-3 rounded-full font-bold shadow-lg transition transform active:scale-95 ${isUploadingAll ? 'bg-gray-600 text-gray-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700 text-white'}`}>
                  {isUploadingAll ? (<><Loader className="w-5 h-5 mr-2 animate-spin" /> Đang tải lên...</>) : (<><UploadCloud className="w-5 h-5 mr-2" /> Upload {images.filter(i => i.status === 'pending' || i.status === 'error').length} Ảnh</>)}
              </button>
          </div>
      )}

      <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} config={config} onSave={(newConfig) => { saveConfig(newConfig); setShowSettings(false); }} />
    </div>
  );
};

export default App;