import employeesJson from "@/data/employees.json";
import { useGetAllEmployeesQuery } from "@/redux/features/employees/employees.api";
import { useMemo } from "react";

/**
 * ONE place that decides where employee data comes from.
 * Use it in BOTH pages (the list page and the details page), so they can never disagree.
 *
 *   true  = read src/data/employees.json   (no backend needed)
 *   false = read the API (http://localhost:5000/api/v1/employees/all-Employee)
 */
export const USE_MOCK = true;

// If your backend paginates, ask for everything (change the name to match your API).
export const FETCH_ARGS: { limit: number } | undefined = { limit: 1000 };

type EmployeeLike = { _id?: string } & Record<string, unknown>;

/** accepts `{ data: [...] }` or a bare `[...]` */
const extract = (payload: unknown): EmployeeLike[] => {
  if (Array.isArray(payload)) return payload as EmployeeLike[];
  const data = (payload as { data?: unknown } | undefined)?.data;
  return Array.isArray(data) ? (data as EmployeeLike[]) : [];
};

/** All employees. Replaces `useGetAllEmployeesQuery(...)` in your pages. */
export function useEmployees<T = EmployeeLike>() {
  const { data, isLoading, isError } = useGetAllEmployeesQuery(
    FETCH_ARGS as never,
    { skip: USE_MOCK }, // do not call the server while using the JSON file
  ) as { data?: unknown; isLoading: boolean; isError: boolean };

  const employees = useMemo(
    () => extract(USE_MOCK ? employeesJson : data) as unknown as T[],
    [data],
  );

  return {
    employees,
    isLoading: USE_MOCK ? false : isLoading,
    isError: USE_MOCK ? false : isError,
  };
}

/** One employee by the id in the URL (/EmployeeDetails/:id). */
export function useEmployee<T = EmployeeLike>(id?: string) {
  const { employees, isLoading, isError } = useEmployees<T>();
  const employee = useMemo(
    () => employees.find((e) => (e as { _id?: string })._id === id),
    [employees, id],
  );
  return { employee, employees, isLoading, isError };
}
