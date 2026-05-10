import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Paper
} from "@mui/material";

export default function DataTable({
  columns,
  rows
}) {
  return (
    <Paper>

      <Table>

        <TableHead>
          <TableRow>

            {columns.map((col) => (
              <TableCell key={col.field}>
                {col.headerName}
              </TableCell>
            ))}

          </TableRow>
        </TableHead>

        <TableBody>

          {rows.map((row, index) => (
            <TableRow key={index}>

              {columns.map((col) => (
                <TableCell key={col.field}>
                  {col.render
                    ? col.render(row)
                    : row[col.field]}
                </TableCell>
              ))}

            </TableRow>
          ))}

        </TableBody>

      </Table>

    </Paper>
  );
}
