export function formatAchievementDate(value) {
  // 저장된 달성 날짜를 YYYY.MM.DD 형식으로 표시
  if (!value) return "미기록";
  // 날짜만 저장된 값은 시간대 변환 없이 그대로 분리
  const dateOnly = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) return `${dateOnly[1]}.${dateOnly[2]}.${dateOnly[3]}`;

  // 그 외 날짜 문자열은 Date로 변환해 유효성 확인
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "미기록";
  // 월과 일을 두 자리로 맞춰 반환
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}.${month}.${day}`;
}
