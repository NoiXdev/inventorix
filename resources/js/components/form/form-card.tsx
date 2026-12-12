import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, cn } from '@noix-dev/brix-react';

/** A card grouping a section of a form: a header area, a content area and an optional footer. */
export function FormCard(props: React.ComponentProps<typeof Card>) {
    return <Card {...props} />;
}

interface HeaderProps extends Omit<React.ComponentProps<'div'>, 'title'> {
    title?: React.ReactNode;
    description?: React.ReactNode;
}

export function FormCardHeader({ title, description, className, children, ...props }: HeaderProps) {
    return (
        <CardHeader className={cn('border-b', className)} {...props}>
            {title && <CardTitle>{title}</CardTitle>}
            {description && <CardDescription>{description}</CardDescription>}
            {children}
        </CardHeader>
    );
}

export function FormCardContent({ className, ...props }: React.ComponentProps<'div'>) {
    return <CardContent className={cn('grid gap-6 pt-2', className)} {...props} />;
}

export function FormCardFooter(props: React.ComponentProps<'div'>) {
    return <CardFooter {...props} />;
}
