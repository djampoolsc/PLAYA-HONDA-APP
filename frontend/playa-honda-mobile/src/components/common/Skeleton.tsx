import './Skeleton.css';

interface SkeletonProps {
  width?: string;
  height?: string;
  rounded?: boolean;
}

export default function Skeleton({
  width = '100%',
  height = '14px',
  rounded = false,
}: SkeletonProps) {
  return (
    <span
      className={`ph-skeleton${rounded ? ' ph-skeleton--rounded' : ''}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}
