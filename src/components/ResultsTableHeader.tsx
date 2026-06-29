const thCell =
  "border border-slate-200 px-3 py-2.5 text-center text-xs font-semibold text-slate-700 bg-slate-100/90";
const thSubCell =
  "border border-slate-200 px-2 py-1.5 text-center text-xs font-medium text-slate-600 bg-slate-100/90";

export function ResultsTableHeaderRows() {
  return (
    <>
      <tr>
        <td className={thCell} rowSpan={2}>
          Задолженность
        </td>
        <td className={thCell} colSpan={3}>
          Период просрочки
        </td>
        <td className={thCell} rowSpan={2}>
          Формула
        </td>
        <td className={thCell} rowSpan={2}>
          Неустойка
        </td>
      </tr>
      <tr>
        <td className={thSubCell}>с</td>
        <td className={thSubCell}>по</td>
        <td className={thSubCell}>дней</td>
      </tr>
    </>
  );
}
