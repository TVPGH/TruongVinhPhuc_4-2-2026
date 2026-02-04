// ==========================================
// Product Dashboard - JavaScript
// API: https://api.escuelajs.co/api/v1/products
// ==========================================

const API_BASE_URL = 'https://api.escuelajs.co/api/v1';

// State Management
let allProducts = [];
let filteredProducts = [];
let categories = [];
let currentPage = 1;
let itemsPerPage = 10;
let sortColumn = null;
let sortDirection = 'asc';
let searchTerm = '';

// ==========================================
// Initialize
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    init();
});

async function init() {
    showLoading(true);
    await Promise.all([
        fetchProducts(),
        fetchCategories()
    ]);
    showLoading(false);
    setupEventListeners();
    renderTable();
    initTooltips();
}

// ==========================================
// Event Listeners
// ==========================================
function setupEventListeners() {
    // Search input with onChange
    document.getElementById('searchInput').addEventListener('input', (e) => {
        searchTerm = e.target.value.toLowerCase();
        currentPage = 1;
        filterProducts();
        renderTable();
    });

    // Items per page
    document.getElementById('itemsPerPage').addEventListener('change', (e) => {
        itemsPerPage = parseInt(e.target.value);
        currentPage = 1;
        renderTable();
    });
}

// ==========================================
// API Functions
// ==========================================
async function fetchProducts() {
    try {
        const response = await fetch(`${API_BASE_URL}/products`);
        if (!response.ok) throw new Error('Failed to fetch products');
        allProducts = await response.json();
        filteredProducts = [...allProducts];
        updateStats();
    } catch (error) {
        console.error('Error fetching products:', error);
        showToast('Lỗi', 'Không thể tải danh sách sản phẩm', 'error');
    }
}

async function fetchCategories() {
    try {
        const response = await fetch(`${API_BASE_URL}/categories`);
        if (!response.ok) throw new Error('Failed to fetch categories');
        categories = await response.json();
        populateCategoryDropdowns();
    } catch (error) {
        console.error('Error fetching categories:', error);
    }
}

async function createProduct() {
    const title = document.getElementById('createTitle').value.trim();
    const price = parseFloat(document.getElementById('createPrice').value);
    const description = document.getElementById('createDescription').value.trim();
    const categoryId = parseInt(document.getElementById('createCategory').value);
    const imagesText = document.getElementById('createImages').value.trim();
    
    // Parse images
    let images = imagesText ? imagesText.split('\n').filter(url => url.trim()) : ['https://placeimg.com/640/480/any'];
    
    // Validate
    if (!title || !price || !description || !categoryId) {
        showToast('Lỗi', 'Vui lòng điền đầy đủ thông tin', 'error');
        return;
    }

    const productData = {
        title,
        price,
        description,
        categoryId,
        images
    };

    try {
        const response = await fetch(`${API_BASE_URL}/products`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(productData)
        });

        if (!response.ok) throw new Error('Failed to create product');
        
        const newProduct = await response.json();
        allProducts.unshift(newProduct);
        filterProducts();
        renderTable();
        
        // Close modal and reset form
        bootstrap.Modal.getInstance(document.getElementById('createModal')).hide();
        document.getElementById('createForm').reset();
        
        showToast('Thành công', 'Đã tạo sản phẩm mới', 'success');
    } catch (error) {
        console.error('Error creating product:', error);
        showToast('Lỗi', 'Không thể tạo sản phẩm', 'error');
    }
}

async function updateProduct() {
    const productId = document.getElementById('editProductId').value;
    const title = document.getElementById('editTitle').value.trim();
    const price = parseFloat(document.getElementById('editPrice').value);
    const description = document.getElementById('editDescription').value.trim();
    const categoryId = parseInt(document.getElementById('editCategory').value);

    if (!title || !price || !description || !categoryId) {
        showToast('Lỗi', 'Vui lòng điền đầy đủ thông tin', 'error');
        return;
    }

    const productData = {
        title,
        price,
        description,
        categoryId
    };

    try {
        const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(productData)
        });

        if (!response.ok) throw new Error('Failed to update product');
        
        const updatedProduct = await response.json();
        
        // Update local data
        const index = allProducts.findIndex(p => p.id == productId);
        if (index !== -1) {
            allProducts[index] = { ...allProducts[index], ...updatedProduct };
        }
        
        filterProducts();
        renderTable();
        
        // Close modal
        bootstrap.Modal.getInstance(document.getElementById('viewEditModal')).hide();
        
        showToast('Thành công', 'Đã cập nhật sản phẩm', 'success');
    } catch (error) {
        console.error('Error updating product:', error);
        showToast('Lỗi', 'Không thể cập nhật sản phẩm', 'error');
    }
}

// ==========================================
// Filter & Sort Functions
// ==========================================
function filterProducts() {
    filteredProducts = allProducts.filter(product => 
        product.title.toLowerCase().includes(searchTerm)
    );
    
    // Apply sorting if active
    if (sortColumn) {
        sortFilteredProducts();
    }
    
    updateStats();
}

function sortProducts(column) {
    if (sortColumn === column) {
        sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        sortColumn = column;
        sortDirection = 'asc';
    }
    
    sortFilteredProducts();
    updateSortIcons();
    renderTable();
}

function sortFilteredProducts() {
    filteredProducts.sort((a, b) => {
        let valA, valB;
        
        if (sortColumn === 'price') {
            valA = a.price;
            valB = b.price;
        } else if (sortColumn === 'title') {
            valA = a.title.toLowerCase();
            valB = b.title.toLowerCase();
        }
        
        if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
        if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
        return 0;
    });
}

function updateSortIcons() {
    const iconTitle = document.getElementById('sortIconTitle');
    const iconPrice = document.getElementById('sortIconPrice');
    
    // Reset icons
    iconTitle.className = 'bi bi-arrow-down-up';
    iconPrice.className = 'bi bi-arrow-down-up';
    
    // Set active icon
    if (sortColumn === 'title') {
        iconTitle.className = sortDirection === 'asc' ? 'bi bi-arrow-up' : 'bi bi-arrow-down';
    } else if (sortColumn === 'price') {
        iconPrice.className = sortDirection === 'asc' ? 'bi bi-arrow-up' : 'bi bi-arrow-down';
    }
}

// ==========================================
// Render Functions
// ==========================================
function renderTable() {
    const tbody = document.getElementById('productTableBody');
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageProducts = filteredProducts.slice(startIndex, endIndex);
    
    tbody.innerHTML = '';
    
    if (pageProducts.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center py-5">
                    <i class="bi bi-inbox display-4 text-muted"></i>
                    <p class="text-muted mt-3">Không tìm thấy sản phẩm</p>
                </td>
            </tr>
        `;
        renderPagination();
        updateStats();
        return;
    }
    
    pageProducts.forEach((product, index) => {
        const row = document.createElement('tr');
        row.style.animationDelay = `${index * 0.05}s`;
        row.className = 'fade-in';
        
        // Get first valid image
        const imageUrl = getValidImageUrl(product.images);
        
        row.innerHTML = `
            <td><span class="badge bg-secondary">#${product.id}</span></td>
            <td>
                <span class="fw-semibold" 
                      data-bs-toggle="tooltip" 
                      data-bs-placement="top" 
                      title="${escapeHtml(product.description || 'No description')}">
                    ${escapeHtml(product.title)}
                </span>
            </td>
            <td><span class="price-tag">$${product.price}</span></td>
            <td><span class="category-badge">${escapeHtml(product.category?.name || 'N/A')}</span></td>
            <td>
                <img src="${imageUrl}" 
                     alt="${escapeHtml(product.title)}" 
                     class="product-image"
                     onerror="this.src='https://via.placeholder.com/60x60?text=No+Image'">
            </td>
        `;
        
        row.addEventListener('click', () => openViewEditModal(product));
        tbody.appendChild(row);
    });
    
    renderPagination();
    updateStats();
    initTooltips();
}

function renderPagination() {
    const pagination = document.getElementById('pagination');
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
    
    pagination.innerHTML = '';
    
    if (totalPages <= 1) return;
    
    // Previous button
    const prevLi = document.createElement('li');
    prevLi.className = `page-item ${currentPage === 1 ? 'disabled' : ''}`;
    prevLi.innerHTML = `<a class="page-link" href="#"><i class="bi bi-chevron-left"></i></a>`;
    prevLi.addEventListener('click', (e) => {
        e.preventDefault();
        if (currentPage > 1) {
            currentPage--;
            renderTable();
        }
    });
    pagination.appendChild(prevLi);
    
    // Page numbers
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, startPage + 4);
    
    for (let i = startPage; i <= endPage; i++) {
        const li = document.createElement('li');
        li.className = `page-item ${i === currentPage ? 'active' : ''}`;
        li.innerHTML = `<a class="page-link" href="#">${i}</a>`;
        li.addEventListener('click', (e) => {
            e.preventDefault();
            currentPage = i;
            renderTable();
        });
        pagination.appendChild(li);
    }
    
    // Next button
    const nextLi = document.createElement('li');
    nextLi.className = `page-item ${currentPage === totalPages ? 'disabled' : ''}`;
    nextLi.innerHTML = `<a class="page-link" href="#"><i class="bi bi-chevron-right"></i></a>`;
    nextLi.addEventListener('click', (e) => {
        e.preventDefault();
        if (currentPage < totalPages) {
            currentPage++;
            renderTable();
        }
    });
    pagination.appendChild(nextLi);
}

function populateCategoryDropdowns() {
    const editSelect = document.getElementById('editCategory');
    const createSelect = document.getElementById('createCategory');
    
    const options = categories.map(cat => 
        `<option value="${cat.id}">${escapeHtml(cat.name)}</option>`
    ).join('');
    
    editSelect.innerHTML = options;
    createSelect.innerHTML = '<option value="">Chọn danh mục...</option>' + options;
}

// ==========================================
// Modal Functions
// ==========================================
function openViewEditModal(product) {
    document.getElementById('editProductId').value = product.id;
    document.getElementById('editTitle').value = product.title;
    document.getElementById('editPrice').value = product.price;
    document.getElementById('editDescription').value = product.description || '';
    
    // Set category
    const categorySelect = document.getElementById('editCategory');
    if (product.category) {
        categorySelect.value = product.category.id;
    }
    
    // Set main image
    const imageUrl = getValidImageUrl(product.images);
    document.getElementById('detailImage').src = imageUrl;
    
    // Render image gallery
    const gallery = document.getElementById('imageGallery');
    if (product.images && product.images.length > 1) {
        gallery.innerHTML = product.images.slice(0, 4).map((img, i) => `
            <img src="${getValidImageUrl([img])}" 
                 alt="Gallery ${i + 1}" 
                 class="product-image me-2 mb-2"
                 style="cursor: pointer;"
                 onclick="document.getElementById('detailImage').src = '${getValidImageUrl([img])}'"
                 onerror="this.src='https://via.placeholder.com/60x60?text=No+Image'">
        `).join('');
    } else {
        gallery.innerHTML = '';
    }
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('viewEditModal'));
    modal.show();
}

// ==========================================
// Export Function
// ==========================================
function exportCSV() {
    if (filteredProducts.length === 0) {
        showToast('Thông báo', 'Không có dữ liệu để xuất', 'warning');
        return;
    }
    
    // CSV Header
    const headers = ['ID', 'Title', 'Price', 'Category', 'Description'];
    
    // Get current page data or all filtered data
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const dataToExport = filteredProducts.slice(startIndex, endIndex);
    
    // Build CSV content
    const csvContent = [
        headers.join(','),
        ...dataToExport.map(product => [
            product.id,
            `"${(product.title || '').replace(/"/g, '""')}"`,
            product.price,
            `"${(product.category?.name || '').replace(/"/g, '""')}"`,
            `"${(product.description || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`
        ].join(','))
    ].join('\n');
    
    // Create and download file
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `products_export_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast('Thành công', `Đã xuất ${dataToExport.length} sản phẩm ra file CSV`, 'success');
}

// ==========================================
// Utility Functions
// ==========================================
function showLoading(show) {
    const spinner = document.getElementById('loadingSpinner');
    const table = document.getElementById('productTable');
    
    spinner.style.display = show ? 'block' : 'none';
    table.style.display = show ? 'none' : 'table';
}

function updateStats() {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, filteredProducts.length);
    
    document.getElementById('totalProducts').textContent = allProducts.length;
    document.getElementById('filteredProducts').textContent = filteredProducts.length;
    document.getElementById('displayedProducts').textContent = 
        filteredProducts.length > 0 ? `${startIndex + 1}-${endIndex}` : '0';
}

function initTooltips() {
    const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]');
    tooltipTriggerList.forEach(el => {
        // Dispose existing tooltip
        const existingTooltip = bootstrap.Tooltip.getInstance(el);
        if (existingTooltip) {
            existingTooltip.dispose();
        }
        // Create new tooltip
        new bootstrap.Tooltip(el);
    });
}

function showToast(title, message, type = 'success') {
    const toastEl = document.getElementById('toastNotification');
    const toastTitle = document.getElementById('toastTitle');
    const toastMessage = document.getElementById('toastMessage');
    const toastIcon = document.getElementById('toastIcon');
    
    toastTitle.textContent = title;
    toastMessage.textContent = message;
    
    // Set icon based on type
    toastIcon.className = 'bi me-2';
    if (type === 'success') {
        toastIcon.classList.add('bi-check-circle-fill', 'text-success');
    } else if (type === 'error') {
        toastIcon.classList.add('bi-x-circle-fill', 'text-danger');
    } else {
        toastIcon.classList.add('bi-exclamation-circle-fill', 'text-warning');
    }
    
    const toast = new bootstrap.Toast(toastEl);
    toast.show();
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function getValidImageUrl(images) {
    if (!images || images.length === 0) {
        return 'https://via.placeholder.com/60x60?text=No+Image';
    }
    
    // Handle array of images
    let url = Array.isArray(images) ? images[0] : images;
    
    // Clean up the URL (remove extra quotes or brackets)
    if (typeof url === 'string') {
        url = url.replace(/[\[\]"]/g, '').trim();
    }
    
    // Validate URL
    if (!url || url === '' || !url.startsWith('http')) {
        return 'https://via.placeholder.com/60x60?text=No+Image';
    }
    
    return url;
}
