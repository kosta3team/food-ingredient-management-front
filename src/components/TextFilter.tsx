interface TextFilterProps {
    label: string;
    name: string;                                   
    value: string;
    placeholder?: string;
    onChange: (name: string, value: string) => void; // 바뀐 input의 name, 값
}

// 라벨이 붙은 글자 입력칸
export default function TextFilter(textFilterProps: TextFilterProps) {
    return (
        <label>
            {textFilterProps.label}
            <input name={textFilterProps.name} value={textFilterProps.value} placeholder={textFilterProps.placeholder}
                onChange={e => textFilterProps.onChange(e.target.name, e.target.value)} />
        </label>
    );
}