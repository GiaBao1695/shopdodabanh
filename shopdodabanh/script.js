    document.addEventListener("DOMContentLoaded", function () {

    /* ===================== CẤU HÌNH & BIẾN TRẠNG THÁI ===================== */
    let isLoggedIn = false; 
    let cart = [];
    const SHIPPING_FEE = 30000; 
    const DISCOUNT_CODES = { "GIABAO2026": 0.15, "WELCOME": 0.1 }; // Mã giảm giá 15% và 10%
    let currentDiscount = 0;

    /* ===================== TẠO GIAO DIỆN GIỎ HÀNG (ADVANCED) ===================== */
    const cartBox = document.createElement("div");
    cartBox.id = "cartBox";
    cartBox.style.cssText = `
        position:fixed; top:80px; right:20px; background:white; width:380px;
        padding:25px; box-shadow:0 15px 50px rgba(0,0,0,0.2); border-radius:15px;
        display:none; z-index:2000; max-height: 85vh; overflow-y: auto;
    `;

    cartBox.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
            <h2 style="font-size:1.5rem; border-left:4px solid #00ff00; padding-left:10px;">Đơn Hàng</h2>
            <button onclick="showCart()" style="background:none; border:none; font-size:24px; cursor:pointer;">&times;</button>
        </div>

        <div id="cartItems" style="margin-bottom:20px;"></div>

        <div style="background:#f9f9f9; padding:15px; border-radius:10px; margin-bottom:15px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
                <span>Tạm tính:</span> <span id="subtotal">0đ</span>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
                <span>Phí giao hàng:</span> <span id="shipFee">0đ</span>
            </div>
            <div id="discountDisplay" style="display:none; justify-content:space-between; margin-bottom:8px; color:#27ae60; font-weight:bold;">
                <span>Giảm giá:</span> <span id="discountVal">0đ</span>
            </div>
            <div style="display:flex; justify-content:space-between; margin-top:10px; font-weight:bold; font-size:1.2rem; color:#d9534f; border-top:1px solid #ddd; padding-top:10px;">
                <span>TỔNG CỘNG:</span> <span id="totalPrice">0đ</span>
            </div>
        </div>

        <div style="margin-bottom:15px; display:flex; gap:5px;">
            <input type="text" id="couponInput" placeholder="Nhập mã giảm giá..." style="flex:1; padding:10px; border:1px solid #ddd; border-radius:5px;">
            <button onclick="applyCoupon()" style="padding:10px 15px; background:#1a1a1a; color:white; border:none; border-radius:5px; cursor:pointer;">Áp dụng</button>
        </div>

        <div id="checkoutForm">
            <input type="text" id="custName" placeholder="Họ tên người nhận" style="width:100%; padding:10px; margin-bottom:8px; border:1px solid #ddd; border-radius:5px;">
            <input type="text" id="phone" placeholder="Số điện thoại" style="width:100%; padding:10px; margin-bottom:8px; border:1px solid #ddd; border-radius:5px;">
            <textarea id="address" placeholder="Địa chỉ giao hàng chi tiết..." style="width:100%; padding:10px; margin-bottom:8px; border:1px solid #ddd; border-radius:5px; height:60px;"></textarea>
            
            <p style="font-weight:bold; font-size:14px; margin:10px 0;">Thanh toán qua:</p>
            <div style="display:flex; gap:10px; margin-bottom:15px;">
                <label style="flex:1; border:1px solid #ddd; padding:10px; border-radius:5px; text-align:center; cursor:pointer;">
                    <input type="radio" name="payment" value="COD" checked> COD
                </label>
                <label style="flex:1; border:1px solid #ddd; padding:10px; border-radius:5px; text-align:center; cursor:pointer;">
                    <input type="radio" name="payment" value="Bank"> Chuyển khoản
                </label>
            </div>
        </div>

        <div id="qrContainer" style="display:none; text-align:center; margin-bottom:15px; padding:10px; border:2px dashed #00ff00; border-radius:10px;">
            <p style="font-size:12px; margin-bottom:5px;">Quét mã để thanh toán đơn hàng</p>
            <img id="qrImg" src="" style="width:200px; height:200px;">
        </div>

        <button id="finalCheckoutBtn" style="width:100%; padding:15px; background:#00ff00; color:black; border:none; font-weight:bold; font-size:1.1rem; border-radius:10px; cursor:pointer; box-shadow:0 4px 15px rgba(0,255,0,0.3);">
            XÁC NHẬN ĐẶT HÀNG
        </button>
    `;
    document.body.appendChild(cartBox);

    /* ===================== LOGIC TƯƠNG TÁC ===================== */

    // 1. Hiệu ứng quả bóng bay
    function playFlyingEffect(e) {
        const ball = document.createElement("div");
        ball.className = "flying-ball";
        ball.innerText = "⚽";
        ball.style.left = e.clientX + "px";
        ball.style.top = e.clientY + "px";
        document.body.appendChild(ball);

        setTimeout(() => {
            ball.style.left = (window.innerWidth - 50) + "px";
            ball.style.top = "20px";
            ball.style.opacity = "0";
            ball.style.transform = "scale(0.5)";
        }, 50);
        setTimeout(() => ball.remove(), 800);
    }

    // 2. Thêm vào giỏ hàng
    const addBtns = document.querySelectorAll(".add-to-cart");
    addBtns.forEach(btn => {
    btn.addEventListener("click", () => {
        
        // 1. Kiểm tra đăng nhập (Giữ nguyên logic cũ của bạn)
        if (!isLoggedIn) {
            alert("Vui lòng đăng nhập để mua sản phẩm!");
            modal.style.display = "block";
            return;
        }

        const card = btn.closest(".product-card");
        const name = card.querySelector("h3").innerText;
        const priceText = card.querySelector(".price").innerText;
        const price = parseInt(priceText.replace(/\D/g, ""));

        // 2. Logic chọn size linh hoạt
        const sizeBox = card.querySelector(".size-select");
        let size = "";

        // CHỈ KIỂM TRA SIZE NẾU CÓ sizeBox (Tức là các mục Áo, Giày)
        if (sizeBox) {
            size = sizeBox.value;
            if (size === "") {
                alert("Vui lòng chọn size áo/giày!");
                return;
            }
        }

        // Nếu không có sizeBox (như mục Phụ kiện), size sẽ để trống và cho phép thêm vào giỏ luôn
        cart.push({
            name: name,
            price: price,
            size: size
        });

        updateCart();
        
        // Hiệu ứng thông báo thêm thành công
        btn.innerText = "Đã thêm ✅";
        setTimeout(() => { btn.innerText = "Thêm vào giỏ"; }, 1000);
    });
});

    // 3. Cập nhật giỏ hàng & Tính toán
    function updateCart() {
        const itemsDiv = document.getElementById("cartItems");
        const countDisplay = document.getElementById("cart-count");
        itemsDiv.innerHTML = "";
        
        let subtotal = 0;
        cart.forEach((item, index) => {
            subtotal += item.price;
            itemsDiv.innerHTML += `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; border-bottom:1px solid #eee; padding-bottom:8px;">
                    <div>
                        <div style="font-weight:bold; font-size:14px;">${item.name}</div>
                        <div style="font-size:12px; color:#666;">Size: ${item.size}</div>
                        <div style="color:#d9534f; font-weight:bold;">${item.price.toLocaleString()}đ</div>
                    </div>
                    <button onclick="removeItem(${index})" style="background:#ffeded; color:red; border:none; padding:5px 10px; border-radius:5px; cursor:pointer;">Xóa</button>
                </div>
            `;
        });
        

        countDisplay.innerText = cart.length;
        const ship = subtotal > 0 ? SHIPPING_FEE : 0;
        const discountAmt = subtotal * currentDiscount;
        const total = subtotal + ship - discountAmt;

        document.getElementById("subtotal").innerText = subtotal.toLocaleString() + "đ";
        document.getElementById("shipFee").innerText = ship.toLocaleString() + "đ";
        document.getElementById("totalPrice").innerText = total.toLocaleString() + "đ";

        if (currentDiscount > 0) {
            document.getElementById("discountDisplay").style.display = "flex";
            document.getElementById("discountVal").innerText = "-" + discountAmt.toLocaleString() + "đ";
        }

        // Cập nhật QR Code nếu đang chọn chuyển khoản
        if (document.querySelector('input[name="payment"]:checked').value === "Bank") {
            updateQR(total);
        }
    }

    // 4. Mã giảm giá
    window.applyCoupon = function() {
        const code = document.getElementById("couponInput").value.trim().toUpperCase();
        if (DISCOUNT_CODES[code]) {
            currentDiscount = DISCOUNT_CODES[code];
            alert(`Áp dụng mã thành công! Bạn được giảm ${currentDiscount * 100}%`);
            updateCart();
        } else {
            alert("Mã giảm giá không chính xác!");
        }
    };

    // 5. QR Code VietQR
    function updateQR(amount) {
        const phone = document.getElementById("phone").value || "KHACH";
        const qrImg = document.getElementById("qrImg");
        if (amount > 0) {
            qrImg.src = `https://img.vietqr.io/image/MB-0981851442-compact.png?amount=${amount}&addInfo=${phone}%20THANH%20TOAN%20GBS`;
            document.getElementById("qrContainer").style.display = "block";
        }
    }

    document.getElementsByName("payment").forEach(radio => {
        radio.addEventListener("change", (e) => {
            if (e.target.value === "Bank") {
                const total = parseInt(document.getElementById("totalPrice").innerText.replace(/\D/g, ""));
                updateQR(total);
            } else {
                document.getElementById("qrContainer").style.display = "none";
            }
        });
    });

  // 6. Thanh toán cuối cùng
document.getElementById("finalCheckoutBtn").addEventListener("click", () => {
    const name = document.getElementById("custName").value;
    const phone = document.getElementById("phone").value;
    const addr = document.getElementById("address").value;

    if (cart.length === 0) { alert("Giỏ hàng đang trống!"); return; }
    if (!name || !phone || !addr) { alert("Vui lòng điền đầy đủ thông tin giao hàng!"); return; }

    const totalPrice = document.getElementById("totalPrice").innerText;
    const date = new Date().toLocaleString('vi-VN');
    const productList = cart.map(i => `${i.name} (x${i.quantity || 1})`).join(", ");

    // LƯU VÀO LOCALSTORAGE
    const order = { 
        userName: JSON.parse(localStorage.getItem("currentUser")).name, // Lưu theo tên tài khoản đang đăng nhập
        customerName: name, 
        total: totalPrice, 
        items: productList, 
        date: date 
    };
    
    let history = JSON.parse(localStorage.getItem("gbs_orders") || "[]");
    history.unshift(order); 
    localStorage.setItem("gbs_orders", JSON.stringify(history));

    alert(`🎉 Đặt hàng thành công!`);

    cart = [];
    updateCart();
    showCart();
    
    // GỌI HÀM HIỂN THỊ NGAY LẬP TỨC
    renderHistory();
});
    window.removeItem = (idx) => { cart.splice(idx, 1); updateCart(); };
    window.showCart = () => { cartBox.style.display = cartBox.style.display === "none" ? "block" : "none"; };

    /* ===================== PHẦN ĐĂNG NHẬP  ===================== */
    const searchInput = document.getElementById("searchInput");
if (searchInput) {
    // 1. Tạo sẵn thẻ thông báo và ẩn nó đi
    const noResultMsg = document.createElement("p");

    noResultMsg.id = "noResultMsg";

    noResultMsg.innerText = "Không tìm thấy sản phẩm phù hợp!";

    noResultMsg.style.cssText = `

        text-align: center;

        width: 100%;

        grid-column: 1 / -1;

        padding: 20px;

        font-weight: bold;

        color: #888;

        display: none;

    `;
    // Chèn thẻ thông báo vào trong lưới sản phẩm (product-grid)
    const productGrid = document.querySelector(".product-grid");
    if (productGrid) {
        productGrid.appendChild(noResultMsg);
    }
    searchInput.addEventListener("input", function () {

        const keyword = this.value.toLowerCase();

        const products = document.querySelectorAll(".product-card");

        let hasProduct = false; 
        products.forEach(product => {

            const name = product.querySelector("h3").innerText.toLowerCase();
            if (name.includes(keyword)) {
                product.style.display = "";
                hasProduct = true; 
            } else {
                product.style.display = "none";
            }
        });
        // 2. Kiểm tra nếu không có sản phẩm nào thì hiện thông báo
        if (!hasProduct) {
            noResultMsg.style.display = "block";
        } else {
            noResultMsg.style.display = "none";

        }

    });

}
window.closeAuthModal = () => document.getElementById("loginModal").style.display = "none";

document.getElementById("loginBtn").onclick = function(e) {
    e.preventDefault();
    if (!isLoggedIn) {
        document.getElementById("loginModal").style.display = "block";
    } else {
        document.getElementById("userMenu").classList.toggle("show");
    }
};

// 2. Chuyển đổi Tab Đăng nhập/Đăng ký
window.toggleAuth = (type) => {
    const isLogin = type === 'login';
    document.getElementById("loginForm").style.display = isLogin ? "block" : "none";
    document.getElementById("regForm").style.display = isLogin ? "none" : "block";
    document.getElementById("tabLogin").classList.toggle("active", isLogin);
    document.getElementById("tabReg").classList.toggle("active", !isLogin);
};

// 3. Chuyển đổi Tab trong Dashboard tài khoản
window.showAccountTab = (tab) => {
    document.querySelectorAll(".account-content").forEach(el => el.classList.remove("active"));
    document.querySelectorAll(".menu-tab").forEach(el => el.classList.remove("active"));
    
    document.getElementById("acc-" + tab).classList.add("active");
    event.currentTarget.classList.add("active");
    
    if(tab === 'history') renderHistory();
};

// 4. Xử lý Đăng ký
document.getElementById("regForm").onsubmit = function(e) {
    e.preventDefault();
    const user = {
        name: document.getElementById("rName").value,
        email: document.getElementById("rEmail").value,
        pass: document.getElementById("rPass").value
    };
    let users = JSON.parse(localStorage.getItem("gbs_users") || "[]");
    if(users.find(u => u.email === user.email)) return alert("Email đã tồn tại!");
    
    users.push(user);
    localStorage.setItem("gbs_users", JSON.stringify(users));
    alert("Đăng ký thành công!");
    toggleAuth('login');
};

// 5. Xử lý Đăng nhập
document.getElementById("loginForm").onsubmit = function(e) {
    e.preventDefault();
    const uVal = document.getElementById("lUser").value;
    const pVal = document.getElementById("lPass").value;
    const users = JSON.parse(localStorage.getItem("gbs_users") || "[]");
    
    const found = users.find(u => (u.email === uVal || u.name === uVal) && u.pass === pVal);
    
    if(found) {
        isLoggedIn = true;
        localStorage.setItem("currentUser", JSON.stringify(found));
        
        // Cập nhật giao diện
        document.getElementById("loginBtn").innerText = "Chào, " + found.name.split(' ').pop();
        document.getElementById("menuUserName").innerText = found.name;
        document.getElementById("menuUserEmail").innerText = found.email;
        document.getElementById("userAvatar").innerText = found.name.charAt(0).toUpperCase();
        
        closeAuthModal();
    } else {
        alert("Sai tài khoản hoặc mật khẩu!");
    }
};

// 6. Đăng xuất
document.getElementById("logoutBtn").onclick = () => {
    isLoggedIn = false;
    localStorage.removeItem("currentUser");
    location.reload();
};
// 7. Lịch sử đơn hàng
function renderHistory() {
    const orders = JSON.parse(localStorage.getItem("gbs_orders") || "[]");
    const user = JSON.parse(localStorage.getItem("currentUser"));
    const list = document.getElementById("historyList"); 
    
    if (!list) return;

    if (!user) {
        list.innerHTML = "<p style='color:#666; font-size:12px;'>Vui lòng đăng nhập.</p>";
        return;
    }

    // Lọc đơn hàng: Chỉ hiện đơn của tài khoản đang đăng nhập
    const myOrders = orders.filter(o => o.userName === user.name);

    if (myOrders.length === 0) {
        list.innerHTML = "<p style='color:#999; font-size:12px; text-align:center; padding:20px;'>Chưa có đơn hàng nào.</p>";
    } else {
        list.innerHTML = myOrders.map(o => `
            <div style="border-bottom:1px solid #eee; padding:10px 0; color:#000;">
                <div style="font-size:10px; color:#888;">🕒 ${o.date}</div>
                <div style="font-weight:bold; font-size:13px; margin:4px 0;">📦 ${o.items}</div>
                <div style="color:#d9534f; font-weight:bold; font-size:13px;">Tổng: ${o.total}</div>
            </div>
        `).join('');
    }
}
    });