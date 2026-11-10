import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

/** Cravio-styled toasts: dark glass card, subtle brand border, bolt icon. */
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      icons={{ success: <span className="text-primary">⚡</span>, info: <span className="text-primary">⚡</span> }}
      toastOptions={{
        unstyled: false,
        classNames: {
          toast:
            "group toast !rounded-2xl !border !border-primary/30 !bg-card/85 !text-card-foreground !shadow-2xl backdrop-blur-xl",
          title: "!font-medium",
          description: "!text-muted-foreground",
          error: "!border-destructive/50",
          actionButton: "!bg-primary !text-primary-foreground",
          cancelButton: "!bg-muted !text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
