
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { createOrganization } from "../../lib/api";

const organizationSchema = z.object({
  name: z
    .string()
    .min(2, "Organization name must be at least 2 characters.")
    .max(100, "Organization name cannot exceed 100 characters."),
  slug: z
    .string()
    .min(2, "Workspace URL must be at least 2 characters.")
    .max(50, "Workspace URL cannot exceed 50 characters.")
    .regex(
      /^[a-z0-9-]+$/,
      "Use lowercase letters, numbers and hyphens only."
    ),
  description: z
    .string()
    .max(300, "Description cannot exceed 300 characters."),
});

type OrganizationFormData = z.infer<typeof organizationSchema>;

export default function OrganizationForm() {
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<OrganizationFormData>({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
    },
  });

  async function onSubmit(data: OrganizationFormData) {
    setSuccessMessage("");
    setErrorMessage("");

    try {
      const result = await createOrganization(data);

      setSuccessMessage(
        `Organization "${result.organization.name}" saved successfully!`
      );

      reset();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mb-8 w-full max-w-2xl space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
    >
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Create Organization
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Enter the details for your new organization.
        </p>
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">
          Organization Name
        </label>
        <input
          {...register("name")}
          placeholder="Example Technologies"
          className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
        />
        {errors.name && (
          <p className="mt-1 text-sm text-red-600">
            {errors.name.message}
          </p>
        )}
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">
          Workspace URL
        </label>
        <input
          {...register("slug")}
          placeholder="example-technologies"
          className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
        />
        {errors.slug && (
          <p className="mt-1 text-sm text-red-600">
            {errors.slug.message}
          </p>
        )}
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">
          Description
        </label>
        <textarea
          {...register("description")}
          rows={4}
          placeholder="Describe your organization..."
          className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
        />
        {errors.description && (
          <p className="mt-1 text-sm text-red-600">
            {errors.description.message}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {isSubmitting ? "Saving..." : "Create Organization"}
      </button>

      {successMessage && (
        <p className="text-sm font-medium text-green-700" role="status">
          {successMessage}
        </p>
      )}

      {errorMessage && (
        <p className="text-sm font-medium text-red-600" role="alert">
          {errorMessage}
        </p>
      )}
    </form>
  );
}

