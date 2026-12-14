import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createNote } from "../../services/noteService";
import { ErrorMessage, Field, Form, Formik } from "formik";
import type { FormikHelpers } from "formik";
import * as yup from "yup";
import type { NewNote, NoteTag } from "../../types/note";
import { noteTags } from "../../types/note";
import { errorMessage } from "../../services/errorMessage";
import css from "./NoteForm.module.css";

interface NoteFormProps {
  onClose: () => void;
}

const initialValues: NewNote = { title: "", content: "", tag: "Todo" };

const validationSchema = yup.object({
  title: yup
    .string()
    .trim()
    .min(3, "Use at least 3 characters")
    .max(50, "Use at most 50 characters")
    .required("Title is required"),
  content: yup.string().max(500, "Use at most 500 characters"),
  tag: yup
    .mixed<NoteTag>()
    .oneOf(noteTags, "Select a supported tag")
    .required("Tag is required"),
});

export default function NoteForm({ onClose }: NoteFormProps) {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationKey: ["notes", "create"],
    mutationFn: createNote,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["notes"] });
      onClose();
    },
  });
  const handleSubmit = async (
    values: NewNote,
    { setStatus }: FormikHelpers<NewNote>,
  ): Promise<void> => {
    setStatus(undefined);
    try {
      await createMutation.mutateAsync({
        ...values,
        title: values.title.trim(),
        content: values.content.trim(),
      });
    } catch (error) {
      setStatus(errorMessage(error, "Could not create the note."));
    }
  };

  return (
    <Formik<NewNote>
      initialValues={initialValues}
      validationSchema={validationSchema}
      onSubmit={handleSubmit}
    >
      {({ isSubmitting, status }) => (
        <Form className={css.form} noValidate>
          <div className={css.formGroup}>
            <label htmlFor="title">Title</label>
            <Field id="title" name="title" type="text" className={css.input} />
            <ErrorMessage name="title" component="span" className={css.error} />
          </div>
          <div className={css.formGroup}>
            <label htmlFor="content">Content</label>
            <Field
              id="content"
              name="content"
              as="textarea"
              rows={8}
              className={css.textarea}
            />
            <ErrorMessage
              name="content"
              component="span"
              className={css.error}
            />
          </div>
          <div className={css.formGroup}>
            <label htmlFor="tag">Tag</label>
            <Field id="tag" name="tag" as="select" className={css.select}>
              {noteTags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </Field>
            <ErrorMessage name="tag" component="span" className={css.error} />
          </div>
          {typeof status === "string" && (
            <p role="alert" className={css.error}>
              {status}
            </p>
          )}
          <div className={css.actions}>
            <button
              type="button"
              className={css.cancelButton}
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={css.submitButton}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Creating…" : "Create note"}
            </button>
          </div>
        </Form>
      )}
    </Formik>
  );
}
