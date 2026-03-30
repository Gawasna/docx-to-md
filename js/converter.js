/**
 * Core Logic Module: Wrapper cho Mammoth & Turndown
 * Sử dụng thư viện toàn cục `mammoth` và `TurndownService` từ CDN
 */

class DocxConverter {
    constructor() {
        // Cấu hình Turndown (HTML -> MD)
        this.turndownService = new TurndownService({
            headingStyle: 'atx', // Sử dụng '#' cho heading thay vì underline
            bulletListMarker: '-', // Danh sách không thứ tự
            codeBlockStyle: 'fenced' // Khối code bằng ```
        });
        
        // Tùy chỉnh thêm các quy tắc Turndown nếu cần (Ví dụ: Giữ nguyên table format)
        this.turndownService.keep(['table', 'tr', 'td', 'th', 'tbody', 'thead']);
    }

    /**
     * Hàm chính để chạy luồng convert (Docx File -> ArrayBuffer -> HTML -> MD)
     * @param {File} file 
     * @returns {Promise<string>} Mã Markdown sau khi parse
     */
    async processFile(file) {
        try {
            const arrayBuffer = await this.readAsArrayBuffer(file);
            
            // Mammoth: Docx -> HTML
            const result = await mammoth.convertToHtml({ arrayBuffer: arrayBuffer });
            const html = result.value;
            const messages = result.messages;
            
            // Xử lý cảnh báo (nếu cần thiết) nhưng không block luồng
            if(messages && messages.length > 0) {
                console.warn(`[Mammoth Hints] ${file.name}:`, messages);
            }

            if (!html) {
                throw new Error("Không lấy được nội dung văn bản từ tệp Docx.");
            }

            // Turndown: HTML -> MD
            const markdown = this.turndownService.turndown(html);
            return markdown;

        } catch (error) {
            console.error(`Error converting file ${file.name}:`, error);
            throw error; // Lỗi sẽ được bắt ở app.js để log ra UI
        }
    }

    /**
     * Đọc đối tượng File dưới dạng ArrayBuffer
     */
    readAsArrayBuffer(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = (e) => reject(new Error("Lỗi ngoại vi khi đọc file nội bộ."));
            reader.readAsArrayBuffer(file);
        });
    }
}

// Cấp quyền truy cập toàn cục cho module App
window.DocxConverter = new DocxConverter();
