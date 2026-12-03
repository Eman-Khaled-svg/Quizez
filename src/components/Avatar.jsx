import Icon from "./Icon";

export default function Avatar({ avatar, className = "h-16 w-16 text-3xl" }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full text-white ${className}`} style={{ background: avatar.color }} aria-hidden="true">
      <Icon n={avatar.icon} />
    </span>
  );
}