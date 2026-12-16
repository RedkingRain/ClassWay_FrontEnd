// 회원가입, 비밀번호 초기화, 비밀번호 변경 화면에서 공통으로 사용하는 비밀번호 규칙
export const PASSWORD_RULE_GUIDE = '12~20자, 공백 없이 영문 8~12자 · 숫자 2~4자 · 특수문자 1자 이상';

export function validatePasswordRule(pw) {
    if (!pw || /\s/.test(pw) || pw.length < 12 || pw.length > 20) return false;
    const letterCount = (pw.match(/[a-zA-Z]/g) || []).length;
    const digitCount = (pw.match(/[0-9]/g) || []).length;
    const specialCount = (pw.match(/[^a-zA-Z0-9\s]/g) || []).length;
    return letterCount >= 8 && letterCount <= 12
        && digitCount >= 2 && digitCount <= 4 && specialCount >= 1;
}
