// 비밀번호 찾기와 로그인 상태의 변경 화면에서 같은 규칙을 사용합니다.
export function validatePasswordRule(pw) {
    if (!pw || /\s/.test(pw) || pw.length < 12 || pw.length > 20) return false;
    const letterCount = (pw.match(/[a-zA-Z]/g) || []).length;
    const digitCount = (pw.match(/[0-9]/g) || []).length;
    const specialCount = (pw.match(/[^a-zA-Z0-9\s]/g) || []).length;
    return letterCount >= 8 && letterCount <= 12
        && digitCount >= 2 && digitCount <= 4 && specialCount >= 1;
}
