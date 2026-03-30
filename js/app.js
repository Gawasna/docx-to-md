/**
 * App Controller / State Manager
 */

document.addEventListener('DOMContentLoaded', () => {
    // Gọi khởi tạo logic cơ bản của UI object
    if (window.UI && typeof UI.init === 'function') {
        UI.init();
    }

    // Biến toàn cục quản lý State của các file
    const fileState = new Map(); // id -> { id, file, name, status: 'pending'|'done'|'error', mdContent: null }
    let idCounter = 0;

    // References rút gọn
    const els = UI.els;
    const converter = window.DocxConverter;

    /** ===== EVENT LISTENERS ===== */
    
    // Nút Clear All
    els.btnClearAll.addEventListener('click', () => {
        if(confirm('Bạn có chắc muốn xóa tất cả file không?')) {
            fileState.clear();
            renderFileList();
            UI.clearPreview();
            UI.clearErrorLogs();
        }
    });

    // Handle Input/Dropzone Flow
    els.dropzone.addEventListener('click', () => els.fileInput.click());
    
    els.fileInput.addEventListener('change', (e) => {
        handleFilesUpload(e.target.files);
        e.target.value = ''; // reset
    });

    // Kéo thả (Drag & ड्रॉप)
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        els.dropzone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        els.dropzone.addEventListener(eventName, () => els.dropzone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        els.dropzone.addEventListener(eventName, () => els.dropzone.classList.remove('dragover'), false);
    });

    els.dropzone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        handleFilesUpload(dt.files);
    }, false);

    /** ===== CORE FUNCTIONS ===== */

    function handleFilesUpload(filesArray) {
        let addedCount = 0;
        for (let i = 0; i < filesArray.length; i++) {
            const rawFile = filesArray[i];
            
            // Validate extension
            if (!rawFile.name.toLowerCase().endsWith('.docx')) {
                UI.showToast(`Bỏ qua file "${rawFile.name}" vì không phải .docx`, 'error');
                continue;
            }

            const fid = `file_${idCounter++}`;
            fileState.set(fid, {
                id: fid,
                file: rawFile,
                name: rawFile.name,
                status: 'pending',
                mdContent: null
            });
            addedCount++;
        }

        if (addedCount > 0) {
            UI.showToast(`Đã thêm ${addedCount} file.`, 'success');
            renderFileList();
        }
    }

    function renderFileList() {
        const arr = Array.from(fileState.values());
        UI.renderFiles(arr, handleSelectTask, handleRemoveTask);
        // Cập nhật Count và bật tắt button chung
        UI.updateFileListCount(fileState.size);
        
        // Kiểm tra xem có file nào done không để mở nút zip
        const hasDone = arr.some(f => f.status === 'done');
        els.btnDownloadZip.disabled = !hasDone;
    }

    // Khi User click vào 1 item Tab bên trái
    function handleSelectTask(id) {
        const task = fileState.get(id);
        if (task) {
            UI.showPreview(task.name, task.mdContent);
            UI.showToast(`Đã chọn: ${task.name}`, 'info');
        }
    }

    // Chức năng xóa 1 mục gốc bên trái
    function handleRemoveTask(id) {
        fileState.delete(id);
        renderFileList();
    }

    // Batch Convert Trigger
    els.btnConvertAll.addEventListener('click', async () => {
        const entries = Array.from(fileState.values()).filter(t => t.status !== 'done');
        if (entries.length === 0) {
            UI.showToast("Không có file mới để convert.", "info");
            return;
        }

        els.btnConvertAll.disabled = true;
        els.btnConvertAll.innerHTML = "Đang xử lý...";
        
        let successCount = 0;
        let errorCount = 0;

        // Xử lý song song bằng Promise.allSettled (Nhanh hơn trên CPU modern)
        // Tuy nhiên do JS chạy đơn luồng, ArrayBuffer và Worker nếu có sẽ làm nó chặn nhẹ. Mammoth khá nhẹ.
        const tasks = entries.map(async (task) => {
            try {
                const md = await converter.processFile(task.file);
                task.mdContent = md;
                task.status = 'done';
                successCount++;
            } catch (err) {
                task.status = 'error';
                errorCount++;
                UI.addErrorLog(task.name, err.message || "Lỗi đọc cấu trúc xml");
            }
        });

        await Promise.allSettled(tasks);

        // Render lại giao diện
        renderFileList();

        if (errorCount > 0) {
            UI.showToast(`Chuyển đổi xong. ${successCount} thành công, ${errorCount} file hỏng.`, 'error');
        } else {
            UI.showToast(`Đã chuyển đổi thành công ${successCount} file.`, 'success');
        }

        // Reset Button
        els.btnConvertAll.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" class="icon" stroke="currentColor" stroke-width="2">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
            </svg> Convert All
        `;
        els.btnConvertAll.disabled = false;
    });

    // Batch Download (Nén ZIP)
    els.btnDownloadZip.addEventListener('click', async () => {
        const doneTasks = Array.from(fileState.values()).filter(t => t.status === 'done');
        
        if (doneTasks.length === 0) return;

        try {
            const zip = new JSZip();
            doneTasks.forEach(task => {
                // Tạo tên file đuôi .md
                const baseName = task.name.replace(/\.[^/.]+$/, "");
                zip.file(`${baseName}.md`, task.mdContent);
            });

            const content = await zip.generateAsync({ type: "blob" });
            saveAs(content, "converted_markdowns.zip");
            UI.showToast("Tải về toàn bộ thành công!", "success");

        } catch (error) {
            console.error(error);
            UI.showToast("Lỗi trong quá trình nén Zip.", "error");
        }
    });

    // Nút copy raw markdown
    els.btnCopyMd.addEventListener('click', () => {
        const textToCopy = els.markdownOutput.value;
        if (!textToCopy) return;

        navigator.clipboard.writeText(textToCopy)
            .then(() => {
                UI.showToast("Đã Copy Markdown vào bộ nhớ tạm!", "success");
            })
            .catch((err) => {
                console.error('Lỗi khi Copy', err);
                UI.showToast("Không thể copy, lỗi hệ thống.", "error");
            });
    });

});
