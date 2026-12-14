export function profileName(user) {
  const name = (user?.full_name || user?.fullName || '').trim();
  return name.toLocaleLowerCase('vi-VN') === 'khách hàng ev' ? '' : name;
}
