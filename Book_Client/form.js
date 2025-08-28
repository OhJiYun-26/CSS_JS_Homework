
const STORAGE_KEY = "books-step06";

function loadBooks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
function saveBooks(books) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
}

/***** 전역 상태 & 엘리먼트 *****/
// 현재 수정 중인 도서 ID
let editingBookId = null;

// querySelector()로 버튼 및 요소 선언
const form = document.querySelector("#bookForm");
const submitButton = document.querySelector("#submitButton");
const cancelButton = document.querySelector("#cancelButton");
const resetButton = document.querySelector("#resetButton");
const messageBox = document.querySelector("#message");
const tbody = document.querySelector("#bookTbody");

// 입력 필드
const $title = document.querySelector("#title");
const $author = document.querySelector("#author");
const $price = document.querySelector("#price");
const $isbn  = document.querySelector("#isbn");

/***** 유틸 *****/
function showMessage(text, type = "success") {
  messageBox.innerHTML = `<div class="msg ${type}">${text}</div>`;
}
function clearMessage() {
  messageBox.innerHTML = "";
}
function readForm() {
  return {
    title: $title.value.trim(),
    author: $author.value.trim(),
    price: $price.value ? Number($price.value) : null,
    isbn: $isbn.value.trim()
  };
}
function setForm(book) {
  $title.value = book?.title ?? "";
  $author.value = book?.author ?? "";
  $price.value = book?.price ?? "";
  $isbn.value = book?.isbn ?? "";
}
function validate(bookData) {
  const errors = [];
  if (!bookData.title) errors.push("제목은 필수입니다.");
  if (!bookData.author) errors.push("저자는 필수입니다.");
  if (bookData.price != null && (isNaN(bookData.price) || bookData.price < 0)) {
    errors.push("가격은 0 이상의 숫자여야 합니다.");
  }
  return errors;
}
function nextId(books) {
  // 자동 증가 ID
  const max = books.reduce((m, b) => Math.max(m, b.id), 0);
  return max + 1;
}

/***** 렌더링 *****/
function renderTable() {
  const books = loadBooks();
  tbody.innerHTML = books.map(b => `
    <tr data-id="${b.id}">
      <td>${b.id}</td>
      <td>${escapeHtml(b.title)}</td>
      <td>${escapeHtml(b.author)}</td>
      <td>${b.price != null ? b.price.toLocaleString() : "-"}</td>
      <td>${b.isbn ? escapeHtml(b.isbn) : "-"}</td>
      <td>
        <button type="button" class="ghost" data-action="edit">수정</button>
        <button type="button" class="danger ghost" data-action="delete">삭제</button>
      </td>
    </tr>
  `).join("");
}
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, s => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[s]));
}

/***** 요구된 함수들 구현 *****/
/** 1) book을 등록하는 createBook(bookData) */
function createBook(bookData) {
  const errors = validate(bookData);
  if (errors.length) {
    showMessage(errors.join("<br>"), "error");
    return;
  }
  const books = loadBooks();
  const id = nextId(books);
  const created = { id, ...bookData };
  books.push(created);
  saveBooks(books);
  renderTable();
  setForm(null);
  clearMessage();
  showMessage(`도서(ID: ${id})가 등록되었습니다.`, "success");
}

/** 2) book을 삭제하는 deleteBook(bookId) */
function deleteBook(bookId) {
  const books = loadBooks();
  const idx = books.findIndex(b => b.id === bookId);
  if (idx === -1) {
    showMessage("존재하지 않는 도서입니다.", "error");
    return;
  }
  books.splice(idx, 1);
  saveBooks(books);
  renderTable();

  // 삭제 도중 편집 중이던 항목이면 폼 초기화
  if (editingBookId === bookId) {
    editingBookId = null;
    setForm(null);
    submitButton.textContent = "등록";
  }
  clearMessage();
  showMessage(`도서(ID: ${bookId})가 삭제되었습니다.`, "success");
}

/** 4) book을 수정하기 전에 데이터를 로드하는 editBook(bookId) */
function editBook(bookId) {
  const books = loadBooks();
  const target = books.find(b => b.id === bookId);
  if (!target) {
    showMessage("수정할 도서를 찾을 수 없습니다.", "error");
    return;
  }
  editingBookId = bookId;
  setForm(target);
  submitButton.textContent = "수정 완료";
  clearMessage();
  showMessage(`도서(ID: ${bookId}) 수정 모드입니다.`, "success");
}

/** 5) book을 수정 처리하는 updateBook(bookId, bookData) */
function updateBook(bookId, bookData) {
  const errors = validate(bookData);
  if (errors.length) {
    showMessage(errors.join("<br>"), "error");
    return;
  }
  const books = loadBooks();
  const idx = books.findIndex(b => b.id === bookId);
  if (idx === -1) {
    showMessage("수정 대상 도서를 찾을 수 없습니다.", "error");
    return;
  }
  books[idx] = { id: bookId, ...bookData };
  saveBooks(books);
  renderTable();

  editingBookId = null;
  setForm(null);
  submitButton.textContent = "등록";
  clearMessage();
  showMessage(`도서(ID: ${bookId})가 수정되었습니다.`, "success");
}


// 테이블 내 버튼(수정/삭제) 이벤트 위임
tbody.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const tr = e.target.closest("tr");
  const id = Number(tr?.dataset?.id);
  if (!id) return;

  const action = btn.dataset.action;
  if (action === "edit") {
    editBook(id);
  } else if (action === "delete") {
    if (confirm(`도서(ID: ${id})를 삭제할까요?`)) {
      deleteBook(id);
    }
  }
});

// 폼 제출: 등록 또는 수정
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = readForm();

  if (editingBookId == null) {
    createBook(data);
  } else {
    updateBook(editingBookId, data);
  }
});

// 취소 버튼: 폼 초기화 & 수정 모드 해제
cancelButton.addEventListener("click", () => {
  setForm(null);
  editingBookId = null;
  submitButton.textContent = "등록";
  clearMessage();
});


resetButton.addEventListener("click", () => {
  if (confirm("모든 도서를 삭제하고 초기화할까요? (데모용)")) {
    localStorage.removeItem(STORAGE_KEY);
    editingBookId = null;
    setForm(null);
    submitButton.textContent = "등록";
    renderTable();
    clearMessage();
    showMessage("데이터가 초기화되었습니다.", "success");
  }
});

// 최초 렌더
renderTable();
