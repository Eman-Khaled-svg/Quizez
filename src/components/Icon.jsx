// أيقونات Font Awesome. الاستخدام: <Icon n="fa-user" />
export default function Icon({ n, className = "" }) {
  return <i className={`fa-solid ${n} ${className}`} aria-hidden="true" />;
}