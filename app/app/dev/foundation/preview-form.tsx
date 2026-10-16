'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const schema = z.object({ name: z.string().trim().min(1, 'Enter a display name.').max(60) });
type Values = z.infer<typeof schema>;

export function FoundationForm() {
  const [message, setMessage] = useState('');
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: '' } });
  return (
    <form noValidate onSubmit={handleSubmit(({ name }) => setMessage(`Validation passed for ${name}. No data was saved.`))}>
      <Label htmlFor="preview-name">Display name</Label>
      <Input id="preview-name" className="mt-2" {...register('name')} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'name-error' : undefined} />
      {errors.name ? <p id="name-error" role="alert" className="mt-2 text-sm text-destructive">{errors.name.message}</p> : null}
      <div className="mt-5 flex flex-wrap gap-3"><Button type="submit">Check form</Button><Button type="button" variant="outline" disabled>Disabled state</Button></div>
      <p role="status" className="mt-4 text-sm text-muted-foreground">{message}</p>
    </form>
  );
}
