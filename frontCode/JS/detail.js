import { formatAchievementDate } from "./date-utils.js";

// 상세 화면 입력 요소와 버튼
const titleField = document.getElementById("titleField");
const detailTextarea = document.getElementById("detail");
const logTextarea = document.getElementById("log");

const titleButton = document.getElementById("titleButton");
const detailButton = document.getElementById("detailButton");
const logButton = document.getElementById("logButton");
const photoInput = document.getElementById("thoughtPhotoInput");
const photoControls = document.getElementById("photoControls");
const photoError = document.getElementById("photoError");
const photoGallery = document.getElementById("thoughtPhotoGallery");
const photoViewer = document.getElementById("photoViewer");
const photoViewerImage = document.getElementById("photoViewerImage");
const closePhotoViewer = document.getElementById("closePhotoViewer");
let thoughtPhotos = [];

// URL의 항목 번호로 상세 데이터 조회
const params = new URLSearchParams(window.location.search);
const indexText = params.get("index");
const index = Number(indexText);
const bucketLists = JSON.parse(localStorage.getItem("bucketLists") || "[]");
const bucketList = indexText === null ? null : bucketLists[index];
const detailTitle = document.getElementById("detailTitle");
const deleteBtn = document.getElementById("deleteButton");

function getLocalDateString() {
  // 현지 시간 기준 YYYY-MM-DD 날짜
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function validateField(field, error) {
  // 빈 입력값 검증 및 오류 표시
  const isValid = field.value.trim() !== "";
  error.hidden = isValid;
  field.classList.toggle("input-error", !isValid);
  field.setAttribute("aria-invalid", String(!isValid));
  return isValid;
}

function renderThoughtPhotos() {
  // 사진 갤러리 렌더링 및 보기·삭제 연결
  photoGallery.replaceChildren();
  photoControls.hidden = logTextarea.disabled;

  thoughtPhotos.forEach((source, index) => {
    const figure = document.createElement("figure");
    figure.className = "thought-photo";

    const openButton = document.createElement("button");
    openButton.type = "button";
    openButton.className = "thought-photo-open";
    openButton.setAttribute("aria-label", `사진 ${index + 1} 크게 보기`);

    const image = document.createElement("img");
    image.src = source;
    image.alt = `달성 소감 사진 ${index + 1}`;
    openButton.appendChild(image);
    openButton.addEventListener("click", () => {
      photoViewerImage.src = source;
      photoViewerImage.alt = `달성 소감 사진 ${index + 1}`;
      photoViewer.showModal();
    });
    figure.appendChild(openButton);

    if (!logTextarea.disabled) {
      // 수정 모드에서만 사진 삭제 버튼 표시
      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "thought-photo-remove";
      removeButton.textContent = "×";
      removeButton.setAttribute("aria-label", `사진 ${index + 1} 삭제`);
      removeButton.addEventListener("click", () => {
        thoughtPhotos.splice(index, 1);
        renderThoughtPhotos();
      });
      figure.appendChild(removeButton);
    }

    photoGallery.appendChild(figure);
  });
}

// 닫기 버튼 또는 배경 클릭으로 사진 뷰어 종료
closePhotoViewer.addEventListener("click", () => photoViewer.close());
photoViewer.addEventListener("click", (event) => {
  if (event.target === photoViewer) photoViewer.close();
});

function compressPhoto(file) {
  // 사진 압축 및 JPEG 데이터 URL 변환
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const maxSize = 1200;
      // 긴 변이 1200px을 넘지 않도록 비율 유지
      const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      // 투명 배경은 흰색으로 채운 뒤 JPEG로 변환
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(objectUrl);
      resolve(canvas.toDataURL("image/jpeg", 0.78));
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("사진을 읽을 수 없습니다."));
    };
    image.src = objectUrl;
  });
}

photoInput.addEventListener("change", async () => {
  // 사진 최대 5장 압축 및 추가
  const selectedFiles = Array.from(photoInput.files || []);
  photoInput.value = "";
  if (selectedFiles.length === 0) return;

  const availableSlots = 5 - thoughtPhotos.length;
  // 남은 칸이 없으면 파일 처리를 시작하지 않음
  if (availableSlots <= 0) {
    photoError.textContent = "사진은 최대 5장까지 추가할 수 있어요.";
    photoError.hidden = false;
    return;
  }

  const filesToAdd = selectedFiles.slice(0, availableSlots);
  // 최대 장수를 넘긴 경우 추가 가능한 파일만 선택
  if (selectedFiles.length > availableSlots) {
    photoError.textContent = "사진은 최대 5장까지 추가할 수 있어요. 가능한 사진만 추가합니다.";
    photoError.hidden = false;
  } else {
    photoError.hidden = true;
  }

  photoInput.disabled = true;
  logButton.disabled = true;
  // 압축 중 중복 입력을 막고 완료 후 버튼을 다시 활성화
  try {
    for (const file of filesToAdd) {
      if (!file.type.startsWith("image/")) continue;
      thoughtPhotos.push(await compressPhoto(file));
      renderThoughtPhotos();
    }
  } catch (error) {
    photoError.textContent = "사진을 불러오지 못했어요. 다른 사진을 선택해주세요.";
    photoError.hidden = false;
  } finally {
    photoInput.disabled = false;
    logButton.disabled = false;
    renderThoughtPhotos();
  }
});

function setEditing(button, field, property) {
  // 입력란 수정 모드 전환
  field.disabled = false;
  button.textContent = property === "thoughts" && bucketList.completed !== true
    ? "달성 완료 및 저장"
    : "저장";
  button.classList.replace("sec-btn", "pri-btn");
  field.focus();
}

if (bucketList) {
  // 저장 데이터 표시 및 달성 날짜 처리
  document.title = bucketList.title || "버킷리스트 상세";
  detailTitle.textContent = bucketList.title || "제목 없음";
  titleField.value = bucketList.title || "";
  detailTextarea.value = bucketList.info || "";
  logTextarea.value = bucketList.thoughts || "";
  thoughtPhotos = Array.isArray(bucketList.thoughtPhotos) ? bucketList.thoughtPhotos : [];
  logButton.textContent = bucketList.completed === true ? "소감 수정하기" : "소감 작성하기";
  renderThoughtPhotos();

  if (bucketList.completed === true) {
    const achievementDate = document.getElementById("achievementDate");
    const completionDate = document.getElementById("completionDate");
    achievementDate.hidden = false;
    completionDate.textContent = formatAchievementDate(bucketList.completedAt);
    if (bucketList.completedAt) completionDate.dateTime = bucketList.completedAt;
  }
}

function completeBucketList() {
  // 필수 입력 검증 및 달성 완료 저장
  if (!bucketList) return;

  const fields = [
    { button: titleButton, field: titleField, property: "title", error: document.getElementById("titleError") },
    { button: detailButton, field: detailTextarea, property: "info", error: document.getElementById("detailError") },
    { button: logButton, field: logTextarea, property: "thoughts", error: document.getElementById("logError") },
  ];
  const invalidFields = fields.filter(({ field, error }) => !validateField(field, error));

  if (invalidFields.length > 0) {
    // 비어 있는 항목을 수정 모드로 열고 첫 입력란에 포커스
    invalidFields.forEach(({ button, field, property }) => {
      if (field.disabled) setEditing(button, field, property);
    });
    invalidFields[0].field.focus();
    return;
  }

  bucketList.title = titleField.value.trim();
  bucketList.info = detailTextarea.value.trim();
  bucketList.thoughts = logTextarea.value.trim();
  bucketList.thoughtPhotos = [...thoughtPhotos];
  bucketList.completed = true;
  bucketList.completedAt = bucketList.completedAt || getLocalDateString();
  bucketLists[index] = bucketList;
  // 완료 상태를 저장한 뒤 목록 화면으로 이동
  localStorage.setItem("bucketLists", JSON.stringify(bucketLists));
  window.location.href = "main.html";
}

function connectEditSave(button, field, property, error, onSaved = null) {
  // 입력란 공통 수정·저장 처리
  field.addEventListener("input", () => {
    // 입력이 바뀌면 오류 표시를 즉시 갱신
    if (!error.hidden) validateField(field, error);
  });

  button.addEventListener("click", () => {
    if (field.disabled) {
      setEditing(button, field, property);
      if (property === "thoughts") renderThoughtPhotos();
      return;
    }

    if (!validateField(field, error)) {
      field.focus();
      return;
    }
    if (!bucketList) return;

    if (property === "thoughts" && bucketList.completed !== true) {
      completeBucketList();
      return;
    }

    // 변경값 저장 후 입력란과 버튼을 보기 모드로 전환
    bucketList[property] = field.value.trim();
    // 소감 저장 시 사진 목록도 함께 반영
    if (property === "thoughts") bucketList.thoughtPhotos = [...thoughtPhotos];
    bucketLists[index] = bucketList;
    localStorage.setItem("bucketLists", JSON.stringify(bucketLists));

    field.disabled = true;
    if (property === "thoughts") renderThoughtPhotos();
    error.hidden = true;
    field.classList.remove("input-error");
    field.setAttribute("aria-invalid", "false");
    button.textContent = property === "thoughts" ? "소감 수정하기" : "수정하기";
    button.classList.replace("pri-btn", "sec-btn");
    if (onSaved) onSaved(field.value.trim());
  });
}

// 제목·상세 내용·소감 수정 및 저장 연결
connectEditSave(
  titleButton,
  titleField,
  "title",
  document.getElementById("titleError"),
  (title) => {
    document.title = title;
    detailTitle.textContent = title;
  },
);
connectEditSave(detailButton, detailTextarea, "info", document.getElementById("detailError"));
connectEditSave(logButton, logTextarea, "thoughts", document.getElementById("logError"));

deleteBtn.addEventListener("click", () => {
  // 삭제 확인 후 목록에서 제거
  if (!bucketList) return;
  const confirmed = window.confirm("이 버킷리스트를 삭제할까요? 삭제한 항목은 복구할 수 없습니다.");
  if (!confirmed) return;

  bucketLists.splice(index, 1);
  localStorage.setItem("bucketLists", JSON.stringify(bucketLists));
  window.location.href = "main.html";
});
