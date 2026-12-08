
export const getEmployeeForm = (req, res) => {
  try {
    const form = {
      formTitle: "Add New Employee",

      fields: [
        {
          name: "employee_code",
          label: "Employee ID",
          type: "text",
          placeholder: "Enter employee ID",
          required: true,
          validation: {
            minLength: 3,
            maxLength: 30
          }
        },
        {
          name: "name",
          label: "Employee Name",
          type: "text",
          placeholder: "Enter employee name",
          required: true,
          validation: {
            minLength: 3,
            maxLength: 100
          }
        },
        {
          name: "email",
          label: "Email Address",
          type: "email",
          placeholder: "Enter email address",
          required: true,
          validation: {
            pattern: "email"
          }
        },
        {
          name: "department",
          label: "Department",
          type: "select",
          required: true,
          options: [
            "Development",
            "HR",
            "Marketing",
            "Finance"
          ]
        },
        {
          name: "designation",
          label: "Designation",
          type: "text",
          placeholder: "Enter designation",
          required: false,
          validation: {
            maxLength: 100
          }
        },
        {
          name: "joining_date",
          label: "Joining Date",
          type: "date",
          required: false
        },
        {
          name: "status",
          label: "Employee Status",
          type: "select",
          required: true,
          options: [
            "Active",
            "Inactive",
            "On Leave"
          ]
        }
      ]
    };

    res.status(200).json({
      success: true,
      form
    });

  } catch (error) {
    console.error("Dynamic form error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to get employee form"
    });
  }
};
