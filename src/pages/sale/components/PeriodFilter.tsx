interface PeriodFilterProps {
    label?: string;                                  // 라벨 글자 (기본: 기간)
    startDate: string;
    endDate: string;
    onChange: (name: string, value: string) => void; // 바뀐 input의 name, 값
}

// 시작일 ~ 종료일 입력칸 
export default function PeriodFilter(periodFilterProps: PeriodFilterProps) {
    return (
        <label className="period">
            {periodFilterProps.label ?? "기간"}
            <div>
                <input type="date" name="startDate" value={periodFilterProps.startDate}
                    onChange={e => periodFilterProps.onChange(e.target.name, e.target.value)} />
                ~
                <input type="date" name="endDate" value={periodFilterProps.endDate}
                    onChange={e => periodFilterProps.onChange(e.target.name, e.target.value)} />
            </div>
        </label>
    );
}