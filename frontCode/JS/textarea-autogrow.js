function resizeTextarea(textarea) {
  // 현재 내용에 맞춰 textarea 높이 조절
  textarea.style.height = "auto";
  textarea.style.height = `${textarea.scrollHeight}px`;
}

// 페이지의 모든 textarea를 자동 높이 조절 대상으로 지정
const autoGrowTextareas = [...document.querySelectorAll("textarea")];

// 초기 높이 설정 및 입력 시 다시 조절
autoGrowTextareas.forEach((textarea) => {
  resizeTextarea(textarea);
  textarea.addEventListener("input", () => resizeTextarea(textarea));
});

// 창 크기 변경 시 줄바꿈에 맞춰 높이 재계산
window.addEventListener("resize", () => {
  autoGrowTextareas.forEach(resizeTextarea);
});
