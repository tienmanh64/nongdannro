// ==========================================
// CẤU HÌNH KẾT NỐI SUPABASE
// ==========================================
const SUPABASE_URL = 'https://eeipvaovidonwbqfxsbb.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_MLyThWGxIB3lKLakEn2RTg_dfLRwiMn';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Quy đổi username thành email nội bộ để dùng Supabase Auth chuẩn NRO
const toInternalEmail = (username) => `${username.toLowerCase().trim()}@nongdannro.online`;

// ==========================================
// 1. CHUYỂN TAB GIAO DIỆN
// ==========================================
function showTab(tabName) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('active'));

  document.getElementById(`tab-${tabName}`).classList.remove('hidden');
  const activeBtn = document.querySelector(`.nav-btn[onclick="showTab('${tabName}')"]`);
  if (activeBtn) activeBtn.classList.add('active');
}

// ==========================================
// 2. TẢI DANH SÁCH TIN TỨC TỪ SUPABASE
// ==========================================
async function loadNews() {
  const newsContainer = document.getElementById('news-list');
  const { data, error } = await supabaseClient
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    newsContainer.innerHTML = '<p>Chưa kết nối được dữ liệu máy chủ.</p>';
    return;
  }

  if (!data || data.length === 0) {
    newsContainer.innerHTML = '<p>Chưa có thông báo mới.</p>';
    return;
  }

  newsContainer.innerHTML = data.map(post => `
    <div class="news-item">
      <h3>${post.is_hot ? '<span class="badge-hot">HOT</span>' : ''}${post.title}</h3>
      <p>${post.content}</p>
    </div>
  `).join('');
}

// ==========================================
// 3. ĐĂNG KÝ TÀI KHOẢN
// ==========================================
document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('reg-username').value.trim();
  const password = document.getElementById('reg-password').value;
  const msgEl = document.getElementById('auth-message');

  msgEl.textContent = 'Đang tạo tài khoản...';

  const { data, error } = await supabaseClient.auth.signUp({
    email: toInternalEmail(username),
    password: password
  });

  if (error) {
    msgEl.textContent = 'Lỗi đăng ký: ' + (error.message.includes('already registered') ? 'Tên tài khoản đã tồn tại!' : error.message);
    return;
  }

  // Lưu thông tin vào bảng accounts
  if (data.user) {
    await supabaseClient.from('accounts').insert([
      { id: data.user.id, username: username }
    ]);
    msgEl.textContent = 'Đăng ký thành công! Đang chuyển vào trang tài khoản...';
    checkUserSession();
  }
});

// ==========================================
// 4. ĐĂNG NHẬP
// ==========================================
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  const msgEl = document.getElementById('auth-message');

  msgEl.textContent = 'Đang đăng nhập...';

  const { error } = await supabaseClient.auth.signInWithPassword({
    email: toInternalEmail(username),
    password: password
  });

  if (error) {
    msgEl.textContent = 'Sai tên tài khoản hoặc mật khẩu!';
    return;
  }

  msgEl.textContent = '';
  checkUserSession();
});

// ==========================================
// 5. KIỂM TRA TRẠNG THÁI ĐĂNG NHẬP & HIỂN THỊ PROFILE
// ==========================================
async function checkUserSession() {
  const { data: { user } } = await supabaseClient.auth.getUser();

  if (user) {
    document.getElementById('nav-auth').classList.add('hidden');
    document.getElementById('nav-profile').classList.remove('hidden');

    const { data: acc } = await supabaseClient
      .from('accounts')
      .select('*')
      .eq('id', user.id)
      .single();

    if (acc) {
      document.getElementById('prof-username').textContent = acc.username;
      document.getElementById('prof-status').textContent = acc.is_active ? 'Đã mở thành viên' : 'Chưa kích hoạt';
      document.getElementById('prof-vnd').textContent = `${acc.vnd.toLocaleString()} VNĐ`;
    }
    showTab('profile');
  } else {
    document.getElementById('nav-auth').classList.remove('hidden');
    document.getElementById('nav-profile').classList.add('hidden');
  }
}

// ==========================================
// 6. ĐỔI MẬT KHẨU & ĐĂNG XUẤT
// ==========================================
document.getElementById('change-pass-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const newPassword = document.getElementById('new-password').value;
  const msgEl = document.getElementById('profile-message');

  const { error } = await supabaseClient.auth.updateUser({ password: newPassword });
  msgEl.textContent = error ? 'Lỗi: ' + error.message : 'Đổi mật khẩu thành công!';
  if (!error) document.getElementById('new-password').value = '';
});

async function logout() {
  await supabaseClient.auth.signOut();
  showTab('home');
  checkUserSession();
}

// Khởi chạy khi mở trang
loadNews();
checkUserSession();
