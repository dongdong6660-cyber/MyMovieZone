import { auth, db } from "./firebase_config.js";
import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  updateDoc
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";
import { initDefaultData } from "./init-data.js";

const adminApp = document.querySelector("#admin-app");
const accessState = document.querySelector("#admin-access-state");
const accessTitle = accessState.querySelector("h1");
const accessDescription = accessState.querySelector("p:not(.section-kicker)");
const adminUser = document.querySelector("#admin-user");
const notice = document.querySelector("#admin-notice");
const movieRows = document.querySelector("#movie-rows");
const movieCount = document.querySelector("#movie-count");
const seedButton = document.querySelector("#seed-samples");
const formPanel = document.querySelector("#movie-form-panel");
const movieForm = document.querySelector("#movie-form");
const saveButton = document.querySelector("#save-movie");
let movies = [];
let editingId = null;
let canManageMovies = false;

function showNotice(message, isError = false) {
  notice.textContent = message;
  notice.classList.toggle("error", isError);
}

function getField(data, ...keys) {
  for (const key of keys) {
    const value = data[key];
    if (typeof value === "string" || typeof value === "number") {
      const text = String(value).trim();
      if (text) return text;
    }
  }
  return "";
}

function showAccessState(title, description) {
  accessTitle.textContent = title;
  accessDescription.textContent = description;
  adminApp.hidden = true;
  accessState.hidden = false;
}

function renderMovies() {
  movieCount.textContent = String(movies.length);
  seedButton.disabled = movies.length > 0;
  movieRows.replaceChildren();

  if (!movies.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.className = "admin-table-message";
    cell.colSpan = 4;
    cell.textContent = "Chưa có phim. Thêm phim mới hoặc nạp dữ liệu mẫu.";
    row.append(cell);
    movieRows.append(row);
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const movie of movies) {
    const row = document.createElement("tr");
    const movieCell = document.createElement("td");
    const movieIdentity = document.createElement("div");
    movieIdentity.className = "admin-movie-identity";

    if (movie.image) {
      const poster = document.createElement("img");
      poster.className = "admin-poster";
      poster.src = movie.image;
      poster.alt = "";
      poster.loading = "lazy";
      poster.addEventListener("error", () => poster.remove(), { once: true });
      movieIdentity.append(poster);
    }

    const name = document.createElement("strong");
    name.textContent = movie.name || "Chưa có tên phim";
    movieIdentity.append(name);
    movieCell.append(movieIdentity);

    const releaseCell = document.createElement("td");
    releaseCell.textContent = movie.release || "—";
    const runtimeCell = document.createElement("td");
    runtimeCell.textContent = movie.runtime || "—";
    const actionsCell = document.createElement("td");
    actionsCell.className = "admin-row-actions";

    const editButton = document.createElement("button");
    editButton.className = "admin-row-button";
    editButton.type = "button";
    editButton.dataset.action = "edit";
    editButton.dataset.movieId = movie.id;
    editButton.textContent = "Sửa";

    const deleteButton = document.createElement("button");
    deleteButton.className = "admin-row-button danger";
    deleteButton.type = "button";
    deleteButton.dataset.action = "delete";
    deleteButton.dataset.movieId = movie.id;
    deleteButton.textContent = "Xóa";

    actionsCell.append(editButton, deleteButton);
    row.append(movieCell, releaseCell, runtimeCell, actionsCell);
    fragment.append(row);
  }
  movieRows.append(fragment);
}

async function loadMovies() {
  movieRows.innerHTML = '<tr><td class="admin-table-message" colspan="4">Đang tải phim...</td></tr>';
  try {
    const snapshot = await getDocs(collection(db, "products"));
    movies = snapshot.docs.map((movieDocument) => {
      const data = movieDocument.data();
      return {
        id: movieDocument.id,
        image: getField(data, "Image", "image"),
        name: getField(data, "Name", "name", "title"),
        runtime: getField(data, "Runtime", "runtime"),
        information: getField(data, "information", "Information", "description"),
        release: getField(data, "release", "Release")
      };
    });
    renderMovies();
  } catch (error) {
    console.error("Không thể tải danh sách phim quản trị:", error);
    showNotice(`Không thể tải phim (${error.code || "unknown"}). Kiểm tra Firestore Rules.`, true);
    movieRows.innerHTML = '<tr><td class="admin-table-message" colspan="4">Không tải được dữ liệu.</td></tr>';
  }
}

function openForm(movie = null) {
  editingId = movie?.id || null;
  movieForm.reset();
  document.querySelector("#movie-form-title").textContent = editingId ? "Chỉnh sửa phim" : "Thêm phim mới";
  saveButton.textContent = editingId ? "Lưu thay đổi" : "Lưu phim";
  if (movie) {
    movieForm.elements.Name.value = movie.name;
    movieForm.elements.Image.value = movie.image;
    movieForm.elements.Runtime.value = movie.runtime;
    movieForm.elements.release.value = movie.release;
    movieForm.elements.information.value = movie.information;
  }
  formPanel.hidden = false;
  formPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  movieForm.elements.Name.focus();
}

function closeForm() {
  formPanel.hidden = true;
  movieForm.reset();
  editingId = null;
}

document.querySelector("#add-movie").addEventListener("click", () => openForm());
document.querySelector("#cancel-form").addEventListener("click", closeForm);
document.querySelector("#cancel-form-bottom").addEventListener("click", closeForm);
document.querySelector("#refresh-movies").addEventListener("click", loadMovies);

movieForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!canManageMovies) return;

  saveButton.disabled = true;
  showNotice("");
  const movieData = {
    Name: movieForm.elements.Name.value.trim(),
    Image: movieForm.elements.Image.value.trim(),
    Runtime: movieForm.elements.Runtime.value.trim(),
    release: movieForm.elements.release.value.trim(),
    information: movieForm.elements.information.value.trim()
  };

  try {
    if (editingId) {
      await updateDoc(doc(db, "products", editingId), movieData);
      showNotice("Đã cập nhật thông tin phim.");
    } else {
      await addDoc(collection(db, "products"), {
        ...movieData,
        createdAt: serverTimestamp()
      });
      showNotice("Đã thêm phim mới.");
    }
    closeForm();
    await loadMovies();
  } catch (error) {
    console.error("Không thể lưu phim:", error);
    showNotice(`Không thể lưu phim (${error.code || "unknown"}). Kiểm tra quyền admin và Firestore Rules.`, true);
  } finally {
    saveButton.disabled = false;
  }
});

movieRows.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button || !canManageMovies) return;
  const movie = movies.find((item) => item.id === button.dataset.movieId);
  if (!movie) return;

  if (button.dataset.action === "edit") {
    openForm(movie);
    return;
  }

  if (button.dataset.action !== "delete" || !window.confirm(`Xóa phim "${movie.name}"?`)) return;
  button.disabled = true;
  try {
    await deleteDoc(doc(db, "products", movie.id));
    showNotice("Đã xóa phim.");
    await loadMovies();
  } catch (error) {
    console.error("Không thể xóa phim:", error);
    showNotice(`Không thể xóa phim (${error.code || "unknown"}). Kiểm tra quyền admin và Firestore Rules.`, true);
    button.disabled = false;
  }
});

seedButton.addEventListener("click", async () => {
  if (!canManageMovies || movies.length > 0) return;
  seedButton.disabled = true;
  showNotice("Đang nạp dữ liệu mẫu...");
  try {
    const inserted = await initDefaultData();
    await loadMovies();
    showNotice(inserted ? "Đã nạp 5 phim mẫu." : "Bộ sưu tập đã có dữ liệu, không thêm phim mẫu.");
  } catch (error) {
    console.error("Không thể nạp phim mẫu:", error);
    showNotice(`Không thể nạp phim mẫu (${error.code || "unknown"}). Kiểm tra quyền admin và Firestore Rules.`, true);
    seedButton.disabled = movies.length > 0;
  }
});

document.querySelector("#sign-out").addEventListener("click", async () => {
  try {
    await signOut(auth);
    window.location.assign("login.html");
  } catch (error) {
    console.error("Không thể đăng xuất:", error);
    showNotice("Không thể đăng xuất. Vui lòng thử lại.", true);
  }
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    showAccessState("Cần đăng nhập", "Đăng nhập bằng tài khoản quản trị để tiếp tục.");
    return;
  }

  try {
    const userSnapshot = await getDoc(doc(db, "users", user.uid));
    if (!userSnapshot.exists() || userSnapshot.data().role !== "admin") {
      showAccessState("Không có quyền truy cập", "Tài khoản này chưa được cấp quyền quản trị.");
      return;
    }

    canManageMovies = true;
    adminUser.textContent = user.displayName?.trim() || user.email || "Admin";
    accessState.hidden = true;
    adminApp.hidden = false;
    await loadMovies();
  } catch (error) {
    console.error("Không thể xác minh quyền admin:", error);
    showAccessState("Không thể xác minh quyền", `Lỗi ${error.code || "unknown"}. Kiểm tra kết nối và Firestore Rules.`);
  }
});
