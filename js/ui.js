/**
 * Giao tiếp Trực quan UI/UX Module
 */

const UI = {
    els: {
        dropzone: document.getElementById('dropzone'),
        fileInput: document.getElementById('file-input'),
        fileList: document.getElementById('file-list'),
        fileCount: document.getElementById('file-count'),
        
        btnConvertAll: document.getElementById('btn-convert-all'),
        btnDownloadZip: document.getElementById('btn-download-zip'),
        btnClearAll: document.getElementById('btn-clear-all'),
        btnCopyMd: document.getElementById('btn-copy-md'),
        
        previewTitle: document.getElementById('preview-filename'),
        markdownOutput: document.getElementById('markdown-output'),
        
        toastContainer: document.getElementById('toast-container'),
        
        errorPanel: document.getElementById('error-log-panel'),
        errorCount: document.getElementById('error-count'),
        errorList: document.getElementById('error-log-list'),
        btnCloseLogs: document.getElementById('btn-close-logs')
    },

    init() {
        // Toggle Log panel
        this.els.btnCloseLogs.addEventListener('click', () => {
            this.els.errorPanel.classList.add('hidden');
        });
    },

    updateFileListCount(count) {
        this.els.fileCount.textContent = count;
        if(count > 0) {
            this.els.btnConvertAll.disabled = false;
        } else {
            this.els.btnConvertAll.disabled = true;
            this.els.btnDownloadZip.disabled = true;
            this.renderEmptyState();
        }
    },

    renderEmptyState() {
        this.els.fileList.innerHTML = '<div class="empty-state">Chưa có file nào được chọn</div>';
        this.clearPreview();
    },

    clearPreview() {
        this.els.previewTitle.textContent = 'Không có lựa chọn';
        this.els.markdownOutput.value = '';
        this.els.btnCopyMd.disabled = true;
    },

    showPreview(filename, mdContent) {
        this.els.previewTitle.textContent = filename;
        this.els.markdownOutput.value = mdContent || '';
        this.els.btnCopyMd.disabled = !mdContent;
    },

    createFileItemElement(fileObj, onSelect, onRemove) {
        const item = document.createElement('div');
        item.className = 'file-item';
        item.dataset.id = fileObj.id;
        
        // Status classes: 'pending', 'done', 'error'
        if (fileObj.status === 'done') item.classList.add('status-done');
        if (fileObj.status === 'error') item.classList.add('status-error');

        let statusText = 'Chờ xử lý';
        if (fileObj.status === 'done') statusText = 'Hoàn tất';
        if (fileObj.status === 'error') statusText = 'Lỗi!';

        item.innerHTML = `
            <div class="file-info" title="${fileObj.name}">
                <span class="file-name">${fileObj.name}</span>
                <span class="file-status">${statusText}</span>
            </div>
            <div class="file-actions">
                <button class="btn-remove-file" title="Xóa">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" class="remove-icon" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>
        `;

        item.addEventListener('click', (e) => {
            if (e.target.closest('.btn-remove-file')) {
                onRemove(fileObj.id);
            } else {
                onSelect(fileObj.id);
                // Cập nhật UI active
                document.querySelectorAll('.file-item').forEach(el => el.classList.remove('active'));
                item.classList.add('active');
            }
        });

        return item;
    },

    renderFiles(filesArray, onSelect, onRemove) {
        if (filesArray.length === 0) {
            this.renderEmptyState();
            return;
        }
        
        this.els.fileList.innerHTML = '';
        filesArray.forEach(f => {
            this.els.fileList.appendChild(this.createFileItemElement(f, onSelect, onRemove));
        });
    },

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = 'ℹ️';
        if (type === 'success') icon = '✅';
        if (type === 'error') icon = '❌';

        toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
        this.els.toastContainer.appendChild(toast);

        // Auto remove
        setTimeout(() => {
            toast.style.animation = 'fadeOut 0.3s ease forwards';
            setTimeout(() => {
                if (toast.parentNode) toast.parentNode.removeChild(toast);
            }, 300);
        }, 3000);
    },

    addErrorLog(filename, errorMessage) {
        this.els.errorPanel.classList.remove('hidden');
        const li = document.createElement('li');
        li.innerHTML = `<strong>${filename}</strong>: ${errorMessage}`;
        this.els.errorList.appendChild(li);
        
        const count = this.els.errorList.children.length;
        this.els.errorCount.textContent = count;
    },
    
    clearErrorLogs() {
        this.els.errorList.innerHTML = '';
        this.els.errorCount.textContent = '0';
        this.els.errorPanel.classList.add('hidden');
    }
};

window.UI = UI;
