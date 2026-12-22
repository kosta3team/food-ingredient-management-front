import { formatNumber } from "../../../utils/format";

interface CardProps {
    title: string;
    value?: number;
    unit: string;
}

export default function SummaryCard(props : CardProps) {
    return (
    <>
        <div>{props.title} <strong>{formatNumber(props.value)}{props.unit}</strong></div>
    </>
    );
}