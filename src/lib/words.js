// 1250.5 -> "One Thousand Two Hundred Fifty Rupees and Fifty Paise Only"
const A = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const B = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const two = x => (x < 20 ? A[x] : B[Math.floor(x / 10)] + (x % 10 ? ' ' + A[x % 10] : ''));
const three = x => (x >= 100 ? A[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : '') + (x % 100 ? two(x % 100) : '');
export function amountInWords(n) {
  let r = Math.floor(n); const p = Math.round((n - r) * 100); let o = '';
  const cr = Math.floor(r / 1e7); r %= 1e7; const lk = Math.floor(r / 1e5); r %= 1e5; const th = Math.floor(r / 1e3); r %= 1e3;
  if (cr) o += three(cr) + ' Crore '; if (lk) o += two(lk) + ' Lakh '; if (th) o += two(th) + ' Thousand '; if (r) o += three(r) + ' ';
  return (o || 'Zero ') + 'Rupees' + (p ? ' and ' + two(p) + ' Paise' : '') + ' Only';
}
