import { Link } from 'react-router-dom';

/**
 * Renders a dashboard-provided link: in-app paths go through the router,
 * absolute URLs (and wa.me, mailto: …) open as a normal anchor in a new tab.
 */
export default function SmartLink({ to, children, ...rest }) {
  const href = (to || '').trim() || '/';

  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
        {children}
      </a>
    );
  }

  return <Link to={href} {...rest}>{children}</Link>;
}
