const initials = (name = "?") =>
  name.split(/[\s.@]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");

export default function Avatar({ name, email, hue = 250, picture, small }) {
  const cls = small ? "avatar sm" : "avatar";
  if (picture) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={cls} src={picture} alt="" width={small ? 36 : 56} height={small ? 36 : 56} />;
  }
  return (
    <span className={cls} style={{ "--h": hue }} aria-hidden="true">
      {initials(name || email)}
    </span>
  );
}
