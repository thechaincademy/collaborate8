import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Helmet } from "react-helmet-async";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <>
      <Helmet>
        <title>Page not found | Collabor8</title>
        <meta name="robots" content="noindex, nofollow" />
        <meta name="description" content="This page is not on Collabor8. Go to the homepage, try the child maintenance calculator, or browse the resources." />
      </Helmet>
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="max-w-lg px-6 text-center">
          <p className="mb-2 font-semibold text-foreground">Collabor8</p>
          <h1 className="mb-4 text-4xl font-bold text-foreground">Page not found</h1>
          <p className="mb-8 text-lg leading-relaxed text-muted-foreground">
            This page is not on Collabor8. You can go back to the homepage, try the child maintenance calculator, or browse the resources.
          </p>
          <p className="space-y-2 text-primary">
            <Link to="/" className="block underline underline-offset-2 hover:text-primary/90">Home</Link>
            <Link to="/child-maintenance-calculator" className="block underline underline-offset-2 hover:text-primary/90">Child maintenance calculator</Link>
            <Link to="/resources" className="block underline underline-offset-2 hover:text-primary/90">Resources</Link>
          </p>
        </div>
      </div>
    </>
  );
};

export default NotFound;
